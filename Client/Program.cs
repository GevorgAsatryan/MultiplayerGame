using Microsoft.AspNetCore.SignalR.Client;
using Microsoft.Extensions.Options;
using Microsoft.VisualBasic.FileIO;
using System;
using System.Diagnostics;
using System.Text;

namespace Client
{
    internal class Program
    {
        private static async Task Main(string[] args)
        {
            var connection = new HubConnectionBuilder()
        .WithUrl("http://localhost:5288/QuestionsGame")
        .Build();

            //Quiz Game

            using var cancellationToken = new CancellationTokenSource();

            bool hasPair = false;

            Console.WriteLine("Enter Username");
            string username = Console.ReadLine();
            string email = Console.ReadLine();
            string password = Console.ReadLine();

            Player user = new Player(username);

            

            connection.On<bool, int>("ShowScore", async (checkedAnswer, score) =>
            {
                if (checkedAnswer == true)
                {
                    Console.WriteLine($"Correct. Your Score: {score}");
                }
            });

            
            connection.On<string>("GameFinished", async (message) =>
            {
                Console.WriteLine(message);
                Console.WriteLine();
                Console.WriteLine("Enter 1 to start again");
                Console.WriteLine("Enter 2 to finish");

                var answer = int.Parse(Console.ReadLine());
                if (answer == 1)
                {
                    await connection.InvokeAsync("StartAgain", user);
                }
                else
                {
                    cancellationToken.Cancel();
                }

            });


            connection.On<string, List<string>, int>("ShowQuestion", async (questionText, options, time) =>
            {
                bool isTimeout = false;
                string? answer = "";
                Console.WriteLine($"Question: {questionText}");
                for (int i = 0; i < options.Count; i++)
                {
                    Console.WriteLine($"{options[i]}");
                }

                Console.WriteLine("Enter your answer. (a,b,c,d)");

                int timerLine = Console.CursorTop;
                Console.WriteLine();
                Console.Write("Your answer: ");

                using var cts = new CancellationTokenSource();

                Task countdownTask = Task.Run(async () =>
                {
                    try
                    {
                        for (int i = time; i > 0; i--)
                        {
                            int left = Console.CursorLeft;
                            int top = Console.CursorTop;
                            Console.SetCursorPosition(0, timerLine);
                            Console.Write($"Time left: {i}s   ");
                            Console.SetCursorPosition(left, top);

                            await Task.Delay(1000, cts.Token);
                        }
                        isTimeout = true;
                    }
                    catch (TaskCanceledException)
                    {
                        
                    }
                }, cts.Token);

                while(!isTimeout)
                {
                    if (Console.KeyAvailable)
                    {
                        var key = Console.ReadKey(intercept: true);
                        if (key.Key == ConsoleKey.Enter)
                        {
                            Console.WriteLine();
                            cts.Cancel();
                            break;
                        }
                        else if (key.Key == ConsoleKey.Backspace && answer.Length > 0)
                        {
                            answer = answer[..^1];
                            Console.Write("\b \b");
                        }
                        else if (!char.IsControl(key.KeyChar))
                        {
                            answer += key.KeyChar;
                            Console.Write(key.KeyChar);
                        }
                    }
                    await Task.Delay(50);
                }
                if (!isTimeout)
                {
                    await connection.InvokeAsync<bool>("SendAndCheckAnswer", user, answer);
                }
                else
                {
                    Console.WriteLine("Timed out.");
                    await connection.InvokeAsync<bool>("SendAndCheckAnswer", user, "Timeout");
                }
            });

            connection.On<string>("WhoWon", async (message) =>
            {
                Console.WriteLine(message);
                Console.WriteLine();
                Console.WriteLine("Enter 1 to start again");
                Console.WriteLine("Enter 2 to finish");

                var answer = int.Parse(Console.ReadLine());
                if (answer == 1)
                {
                    await connection.InvokeAsync("StartAgain", user);
                }
                else
                {
                    cancellationToken.Cancel();
                }
            });

            connection.On<string>("UserWarning", async (warning) =>
            {
                Console.WriteLine($"{warning}");

                Console.WriteLine("Enter Username");
                username = Console.ReadLine();

                user = new Player(username);

                var isRegistered = await connection.InvokeAsync<bool>("RegisterUser", user);

                if (isRegistered)
                {
                    var hasPair = await connection.InvokeAsync<bool>("FindPair", user);
                    if (hasPair)
                    {
                        await connection.InvokeAsync("RequestQuestion", user);
                    }
                }

            });

            connection.On<string>("PairFound", async (message) =>
            {
                Console.WriteLine($"{message}");

            });
            connection.On<string>("PairLookUp", async (message) =>
            {
                Console.WriteLine($"{message}");

            });
            
            //connection.On<string>("PairNotFound", async (message) =>
            //{
            //    Console.WriteLine($"{message}");

            //    Console.WriteLine("Enter 1 to try again");
            //    Console.WriteLine("Enter 2 to exit");

            //    int answer = int.Parse(Console.ReadLine());

            //    switch(answer)
            //    {
            //        case 1:
            //            hasPair = await connection.InvokeAsync<bool>("FindPair", user);
            //            break;
            //        case 2:
            //            cancellationToken.Cancel();
            //            break;
            //    }
            //});


            Console.WriteLine("Connecting to server...");
            await connection.StartAsync();
            Console.WriteLine("Connected successfully!");
            Console.WriteLine(connection.ConnectionId);


            var isRegistered = await connection.InvokeAsync<bool>("Register", username, email, password);

            try
            {
                await Task.Delay(-1, cancellationToken.Token);
            }
            catch(Exception ex)
            {
                Console.WriteLine("Goodbye.");
                Console.ReadLine();
            }
        }
        }
    }

