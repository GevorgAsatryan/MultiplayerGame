using Microsoft.AspNetCore.SignalR;
using Microsoft.Extensions.Options;
using System.ComponentModel;
using System.Text.Json;

namespace Sever
{
    public class QuestionsGame : Hub
    {
        private static readonly object Lock = new object();
        public static List<Question> Questions = new List<Question>()
        { 
            new Question("Two days ago, I was 25 years old, and next year I will be 28. What day is my birthday?", new List<string> { "A) January 1", "B) February 29", "C) December 30", "D) December 31" }, "D"),
            new Question("You are running a race and you overtake the person in second place. What place are you in now?", new List<string> { "A) 1st", "B) 2nd", "C) 3rd", "D) Last" }, "B"),
            new Question("A man builds a house with four sides of rectangular construction. Each side has a southern exposure. A bear walks by the house. What color is the bear?", new List<string> { "A) Black", "B) Brown", "C) White", "D) Grey"}, "C"), 
            new Question("Mary's father has 5 daughters: Chacha, Cheche, Chichi, Chocho, and...? What is the fifth daughter's name?",new List<string> { "A) Chuchu", "B) Mary", "C) Anna", "D) Lily" }, "B"),
            new Question("A man is trapped in a room with only two possible exits: a door made of magnifying glasses that will fry anyone instantly when the sun shines, and a door with a fire-breathing dragon. How does he escape?",new List<string> { "A) He waits until nightfall to go through the glass door", "B) He fights the dragon", "C) He breaks the magnifying glass with a rock", "D) He cannot escape" }, "A") 
        };

        public Random Random = new Random();
        public static List<Player> userData = new List<Player>();
        public static Dictionary<string, Players> groups = new Dictionary<string, Players>();
        private string GameDetails = @"C:\Users\Admin\Desktop\QuizGame\Game.txt";
        private string JsonString = "";
        public async Task CleanUserData(Player user)
        {
            var group = groups[user.GroupName];
            string groupName = user.GroupName;
            if (user != null)
            {
                user.Score = 0;
                user.CurrentQuestion = 0;
                user.Answers.Clear();
                user.HasPair = false;
                user.IsLost = false;
                user.IsWon = false;
                if (group.Player1.Username == user.Username)
                {
                    group.Player1.GroupName = null;
                }
                else
                {
                    group.Player2.GroupName = null;
                }
                if (group.Player1.GroupName == null && group.Player2.GroupName == null)
                {
                    groups.Remove(groupName);
                }
            }
        }

        public async Task StartAgain(Player user)
        {
            var currentUser = userData.First(userD => userD.Username == user.Username);
            await CleanUserData(currentUser);
            await FindPair(currentUser);
        }
        public void PrintData()
        {
            JsonString = JsonSerializer.Serialize(groups);
            File.AppendAllText(GameDetails, JsonString + Environment.NewLine + Environment.NewLine);
        }
        public async Task<bool> RegisterUser(Player user)
        {

            lock (Lock)
            {
                Player? currentUser = null;

                currentUser = userData.FirstOrDefault(userD => userD.Username == user.Username);

                if (currentUser == null)
                {
                    user.ConnectionID = Context.ConnectionId;
                    userData.Add(user);
                    PrintData();
                    currentUser = userData.FirstOrDefault(userD => userD.Username == user.Username);
                    FindPair(currentUser).GetAwaiter().GetResult();
                    return true;
                }
                else
                {
                    Clients.Caller.SendAsync("UserWarning", "User already exists.");
                    return false;
                }
            }
            
        }


        public async Task<bool> FindPair(Player currentUser)
        {
            string? groupName = null;

            await Clients.Caller.SendAsync("PairLookUp", "Looking for pair.");

            if (currentUser == null)
            {
                return false;
            }
            if (currentUser.HasPair == true)
            {
                return false;
            }


            if (currentUser.HasPair == false)
            {
                var pair = userData.FirstOrDefault(player => player != currentUser && !player.HasPair);

                if (pair != null)
                {
                    groupName = currentUser.Username + pair.Username;
                    currentUser.GroupName = groupName;
                    groups.Add(groupName, new Players(currentUser, pair));
                    PrintData();
                    currentUser.HasPair = true;
                    pair.HasPair = true;
                    pair.GroupName = groupName;
                }

                if (currentUser.GroupName != null && groups.TryGetValue(currentUser.GroupName, out var players))
                {
                    await Clients.Client(players.Player1.ConnectionID)
                        .SendAsync("PairFound", $"Your pair is {players.Player2.Username}");
                    PrintData();
                    await RequestQuestion(players.Player1);

                    await Clients.Client(players.Player2.ConnectionID)
                        .SendAsync("PairFound", $"Your pair is {players.Player1.Username}");
                    PrintData();
                    await RequestQuestion(players.Player2);

                    return true;
                }
            }

            return false;
        }
        public async Task<bool> RequestQuestion(Player user)
        {
            if (user == null)
            {
                await Clients.Caller.SendAsync("Warning", "User not found.");

                return false;
            }
            else
            {
                if (user.Answers.Count < Questions.Count)
                {
                    bool isShowed = false;

                    while (!isShowed)
                    {
                        int question = Random.Next(0, 5);
                        if (!user.Answers.ContainsKey(question))
                        {
                            await Clients.Client(user.ConnectionID).SendAsync("ShowQuestion", Questions[question].Text, Questions[question].Options);
                            user.CurrentQuestion = question;
                            isShowed = true;
                        }
                    }
                    
                }
            }
            return true;
        }

        public async Task<bool> SendAndCheckAnswer(Player user, string answer)
        {
            if (answer == null || user == null)
            {
                return false;
            }

            var currentUser = userData.First(userD => userD.Username == user.Username);
           
            var correctAnswer = Questions[currentUser.CurrentQuestion].Correct;

            if (correctAnswer.Equals(answer, StringComparison.InvariantCultureIgnoreCase))
            {
                currentUser.Score++;
                currentUser.Answers.Add(currentUser.CurrentQuestion, answer);
                await Clients.Caller.SendAsync("ShowScore", true, currentUser.Score);
                var isCompared = await CompareUsers(currentUser.GroupName);
                if (isCompared && currentUser.HasFinished == false)
                {
                    PrintData();
                    await RequestQuestion(currentUser);
                }
                return true;
            }
            else
            {
                if (currentUser.Username == groups[currentUser.GroupName].Player1.Username)
                {
                    groups[currentUser.GroupName].Player2.IsWon = true;
                }
                else
                {
                    groups[currentUser.GroupName].Player1.IsWon = true;
                }
                await Clients.Caller.SendAsync("ShowScore", false, currentUser.Score);
                await CompareUsers(currentUser.GroupName);
                return false;
            }

        }

        public async Task<bool> CompareUsers(string? groupName)
        {
            if (groupName != null)
            {
                var containsGroup = groups.ContainsKey(groupName);

                if (containsGroup)
                {
                    if (!groups[groupName].Player1.HasFinished)
                    {
                        if(await Compare(groups[groupName].Player1, groups[groupName].Player2))
                        {
                            return true;
                        }
                    }
                    if (!groups[groupName].Player2.HasFinished)
                    {

                        if (await Compare(groups[groupName].Player2, groups[groupName].Player1))
                        {
                            return true;
                        }
                    }

                    return true;
                }
            }
            return false;
        }

        public async Task<bool> Compare(Player player1, Player player2)
        {
            if (player2.IsWon)
            {
                await Clients.Caller.SendAsync("GameFinished", "You Lost");
                player1.IsLost = true;
                player2.IsWon = false;
                return true;
            }
            else if (player2.IsLost)
            {
                await Clients.Caller.SendAsync("WhoWon", "You Won");
                player1.IsWon = true;
                return true;
            }
            else if (player1.Answers.Count == Questions.Count)
            {
                await Clients.Caller.SendAsync("WhoWon", "You Won");
                player1.IsWon = true;
                return true;
            }
            return false;
        }
        
    }
}
