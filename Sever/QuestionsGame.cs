using Microsoft.AspNetCore.SignalR;
using Microsoft.Extensions.Options;

namespace Sever
{
    public class QuestionsGame : Hub
    {
        public static List<Question> Questions = new List<Question>()
        { 
            new Question("Two days ago, I was 25 years old, and next year I will be 28. What day is my birthday?", new List<string> { "A) January 1", "B) February 29", "C) December 30", "D) December 31" }, "D"),
            new Question("You are running a race and you overtake the person in second place. What place are you in now?", new List<string> { "A) 1st", "B) 2nd", "C) 3rd", "D) Last" }, "B"),
            new Question("A man builds a house with four sides of rectangular construction. Each side has a southern exposure. A bear walks by the house. What color is the bear?", new List<string> { "A) Black", "B) Brown", "C) White", "D) Grey"}, "C"), 
            new Question("Mary's father has 5 daughters: Chacha, Cheche, Chichi, Chocho, and...? What is the fifth daughter's name?",new List<string> { "A) Chuchu", "B) Mary", "C) Anna", "D) Lily" }, "B"),
            new Question("A man is trapped in a room with only two possible exits: a door made of magnifying glasses that will fry anyone instantly when the sun shines, and a door with a fire-breathing dragon. How does he escape?",new List<string> { "A) He waits until nightfall to go through the glass door", "B) He fights the dragon", "C) He breaks the magnifying glass with a rock", "D) He cannot escape" }, "A") 
        };

        public Random Random = new Random();
        public static List<User> userData = new List<User>();

        public async Task CleanUserData(User user)
        {
            var isFound = false;
            User currentUser = null;
            foreach (var userD in userData)
            {
                if (userD.Username == user.Username)
                {
                    isFound = true;
                    currentUser = userD;
                }
            }

            if (isFound)
            {
                currentUser.Score = 0;
                currentUser.CurrentQuestion = 0;
                currentUser.Answers.Clear();
            }
        }
        public async Task<bool> RegisterUser(User user)
        {
            var isFound = false;
            foreach (var userD in userData)
            {
                if (userD.Username == user.Username)
                {
                    isFound = true;
                }
            }
            if (!isFound)
            {
                userData.Add(user);
                return true;
            }
            else
            {
                await Clients.Caller.SendAsync("UserWarning", "User already exists.");
                return false;
            }
        }

        public async Task<bool> RequestQuestion(User user)
        {
            User currentUser = null;

            if (user == null)
            {
                return false;
            }
            foreach (var userD in userData)
            {
                if (userD.Username == user.Username)
                {
                    currentUser = userD;
                }
            }
            if (currentUser == null)
            {
                await Clients.Caller.SendAsync("Warning", "User not found.");
                return false;
            }
            else
            {
                if (currentUser.Answers.Count < Questions.Count)
                {
                    bool isShowed = false;

                    while (!isShowed)
                    {
                        int question = Random.Next(0, 5);
                        if (!currentUser.Answers.ContainsKey(question))
                        {
                            await Clients.Caller.SendAsync("ShowQuestion", Questions[question].Text, Questions[question].Options);
                            currentUser.CurrentQuestion = question;
                            isShowed = true;
                        }
                    }
                    
                }
                else
                {
                    await Clients.Caller.SendAsync("GameFinished", currentUser.Score);
                }
            }
            return true;
        }

        public async Task<bool> SendAndCheckAnswer(User user, string answer)
        {
            User currentUser = null;

            if (answer == null || user == null)
            {
                return false;
            }
            foreach (var userD in userData)
            {
                if (userD.Username == user.Username)
                {
                    currentUser = userD;
                }
            }
            var correctAnswer = Questions[currentUser.CurrentQuestion].Correct;

            if (correctAnswer.Equals(answer, StringComparison.InvariantCultureIgnoreCase))
            {
                currentUser.Score++;
                currentUser.Answers.Add(currentUser.CurrentQuestion, answer);
                await Clients.Caller.SendAsync("CheckAnswer", true, currentUser.Score);
                await RequestQuestion(user);
                return true;
            }
            else
            {
                await Clients.Caller.SendAsync("CheckAnswer", false, currentUser.Score);
                return false;
            }

        }
        
    }
}
