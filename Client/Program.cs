using Microsoft.AspNetCore.SignalR.Client;
using Microsoft.Extensions.Options;
using Microsoft.VisualBasic.FileIO;
using System;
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

            var game = true;

            Console.WriteLine("Enter Username");
            string username = Console.ReadLine();

            User user = new User(username);


            connection.On<bool, int>("CheckAnswer", async (checkedAnswer, score) =>
            {
                if (checkedAnswer == true)
                {
                    Console.WriteLine($"Correct. Your Score: {score}");
                }
                else
                {
                    Console.WriteLine("Incorrect. Game Over. Thank you.");
                    game = false;
                    Console.WriteLine("Enter 1 to start again");
                    Console.WriteLine("Enter 2 to finish");

                    var answer = int.Parse(Console.ReadLine());
                    if (answer == 1)
                    {
                        await connection.InvokeAsync("CleanUserData", user);
                        await connection.InvokeAsync<bool>("RequestQuestion", user);
                    }
                    else
                    {
                        cancellationToken.Cancel();
                    }
                }
            });

            connection.On<int>("GameFinished", async (score) =>
            {
                Console.WriteLine("You Won");
                Console.WriteLine($"Score: {score}");
                Console.WriteLine();
                Console.WriteLine("Enter 1 to start again");
                Console.WriteLine("Enter 2 to finish");

                var answer = int.Parse(Console.ReadLine());
                if (answer == 1)
                {
                    await connection.InvokeAsync("CleanUserData", user);
                    await connection.InvokeAsync<bool>("RequestQuestion", user);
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

            connection.On<string>("UserWarning", async (warning) =>
            {
                Console.WriteLine($"{warning}");

                Console.WriteLine("Enter Username");
                username = Console.ReadLine();

                user = new User(username);

                var isRegistered = await connection.InvokeAsync<bool>("RegisterUser", user);

                if (isRegistered)
                {
                    await connection.InvokeAsync("RequestQuestion", user);
                }

            });

            Console.WriteLine("Connecting to server...");
            await connection.StartAsync();
            Console.WriteLine("Connected successfully!");


            var isRegistered = await connection.InvokeAsync<bool>("RegisterUser", user);

            if (isRegistered)
            {
                await connection.InvokeAsync("RequestQuestion", user);
            }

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

