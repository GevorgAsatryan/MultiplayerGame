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


            connection.On<string, List<string>>("ShowQuestion", async (questionText, options) =>
            {
                Console.WriteLine($"Question: {questionText}");
                for (int i = 0; i < options.Count; i++)
                {
                    Console.WriteLine($"{options[i]}");
                }

                Console.WriteLine("Enter your answer.");
                string answer = Console.ReadLine();

                await connection.InvokeAsync<bool>("SendAndCheckAnswer", user, answer);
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


            var isRegistered = await connection.InvokeAsync<bool>("RegisterUser", user);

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

