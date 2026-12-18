using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.SignalR;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;
using Sever.Services;
using System.ComponentModel;
using System.Net.NetworkInformation;
using System.Text.Json;

namespace Sever
{
    public class QuestionsGame : Hub
    {
        private static readonly object Lock = new object();
        static readonly CancellationTokenSource s_cts = new CancellationTokenSource();
        private readonly MultiplayerGameDbContext _db;
        public QuestionsGame(MultiplayerGameDbContext db)
        {
            _db = db;
        }

        public Random Random = new Random();
        public static List<Player> userData = new List<Player>();
        public static Dictionary<string, Players> _groups = new Dictionary<string, Players>();
        private string GameDetails = @"C:\Users\Admin\Desktop\QuizGame\Game.txt";
        private string JsonString = "";
        
        public void PrintData()
        {
            JsonString = JsonSerializer.Serialize(Groups);
            File.AppendAllText(GameDetails, JsonString + Environment.NewLine + Environment.NewLine);
        }

        public async Task JoinGroup(int quizId)
        {
            var userId = Context.UserIdentifier;

            if (string.IsNullOrEmpty(userId))
            {
                await Clients.Caller.SendAsync("JoinGroupFailed", "You must log in first.");
                return;
            }

            var quiz = await _db.Quizzes.FirstOrDefaultAsync(q => q.Id == quizId);

            if (quiz == null)
            {
                await Clients.Caller.SendAsync("JoinGroupFailed", "Quiz not found.");
                return;
            }

            if (quiz.StartDate > DateTime.UtcNow)
            {
                await Clients.Caller.SendAsync("QuizNotStarted", new
                {
                    Message = "The quiz has not started yet.",
                    StartDate = quiz.StartDate
                });

                return;
            }

            var isRegistered = await _db.QuizGroupMembers.AnyAsync(m => m.QuizId == quizId && m.UserId == userId);

            if (!isRegistered)
            {
                await Clients.Caller.SendAsync("JoinGroupFailed", "You must register for this quiz first.");
                return;
            }

            var groupName = "quiz-" + quiz.Id;
            var username = Context.User?.Identity?.Name ?? "Unknown";

            await Groups.AddToGroupAsync(Context.ConnectionId, groupName);

            lock (Lock)
            {
                if (!_groups.ContainsKey(groupName))
                {
                    _groups[groupName] = new Players();
                }

                var player = _groups[groupName].Users.FirstOrDefault(p => p.UserId == userId);

                if (player == null)
                {
                    _groups[groupName].Users.Add(new Player
                    {
                        UserId = userId,
                        Username = username,
                        QuizId = quiz.Id,
                        GroupName = groupName,
                        ConnectionID = Context.ConnectionId
                    });
                }
                else
                {
                    player.ConnectionID = Context.ConnectionId;
                }
            }

            await Clients.Group(groupName).SendAsync("PlayersUpdated", GetGroupPlayers(groupName));

            await Clients.Caller.SendAsync("JoinGroupSuccessful", new
            {
                GroupId = quiz.Id,
                QuizId = quiz.Id,
                GroupName = groupName,
                Topic = quiz.Topic,
                StartDate = quiz.StartDate
            });
        }

        public List<object> GetGroupPlayers(string groupName)
        {
            lock (Lock)
            {
                if (!_groups.TryGetValue(groupName, out var group))
                    return new List<object>();

                return group.Users.Select(p => (object)new
                {
                    p.UserId,
                    p.Username
                }).ToList();
            }
        }
        public async Task RequestQuestion()
        {
            var userId = Context.UserIdentifier;

            if (string.IsNullOrEmpty(userId))
            {
                await Clients.Caller.SendAsync("QuestionError", "You must log in first.");
                return;
            }

            Player? player = null;

            lock (Lock)
            {
                foreach (var group in _groups.Values)
                {
                    player = group.Users.FirstOrDefault(p => p.UserId == userId && p.ConnectionID == Context.ConnectionId);

                    if (player != null)
                    {
                        break;
                    }
                }
            }

            if (player == null)
            {
                await Clients.Caller.SendAsync("QuestionError", "You have not joined a quiz.");
                return;
            }

            if (player.IsFinished)
            {
                await Clients.Caller.SendAsync("QuestionError", "You have already finished the quiz.");
                return;
            }

            var answeredQuestionIds = player.Answers.Keys.ToList();

            var question = await _db.Questions.Include(q => q.QuestionOptions).Where(q => q.QuizId == player.QuizId && !q.IsAdditional && !answeredQuestionIds.Contains(q.Id)).OrderBy(q => q.Id).FirstOrDefaultAsync();

            if (question == null)
            {
                lock (Lock) 
                { 
                    player.IsFinished = true;
                }
                await FinishQuiz(player.GroupName);
                await Clients.Caller.SendAsync("WaitingForOthers");
                return;
            }

            lock (Lock)
            {
                player.CurrentQuestion = question.Id;
            }

            await Clients.Caller.SendAsync("ReceiveQuestion", new
            {
                question.Id,
                question.Text,
                question.Time,
                question.Type,
                Options = question.QuestionOptions
                    .Select(o => o.OptionText)
                    .ToList()
            });
        }

        public async Task<bool> SendAndCheckAnswer(string answer)
        {
            var userId = Context.UserIdentifier;

            if (string.IsNullOrEmpty(userId))
            {
                return false;
            }

            if (string.IsNullOrWhiteSpace(answer))
            {
                return false;
            }

            Player? currentUser = null;

            lock (Lock)
            {
                foreach (var group in _groups.Values)
                {
                    currentUser = group.Users.FirstOrDefault(p => p.UserId == userId && p.ConnectionID == Context.ConnectionId);

                    if (currentUser != null)
                    { 
                        break;
                    }
                }
            }

            if (currentUser == null)
            {
                await Clients.Caller.SendAsync("Warning", "Player not found.");
                return false;
            }

            if (currentUser.IsFinished || currentUser.CurrentQuestion == 0)
            {
                return false;
            }

            int questionId = currentUser.CurrentQuestion;

            lock (Lock)
            {
                if (currentUser.Answers.ContainsKey(questionId))
                { 
                    return false;
                }
            }

            var correctAnswer = await _db.Questions.Where(q => q.Id == questionId && q.QuizId == currentUser.QuizId).Select(q => q.Correct).FirstOrDefaultAsync();

            if (correctAnswer == null)
            {
                return false;
            }

            bool isTimeout = answer == "Timeout";

            bool isCorrect = !isTimeout && correctAnswer.Equals(answer, StringComparison.OrdinalIgnoreCase);

            var quizAnswer = new QuizAnswer
            {
                UserId = userId,
                QuizId = currentUser.QuizId,
                QuestionId = questionId,
                Answer = isTimeout ? null : answer,
                IsCorrect = isCorrect,
                IsTimeout = isTimeout,
                SubmittedAt = DateTime.UtcNow
            };

            _db.QuizAnswers.Add(quizAnswer);
            await _db.SaveChangesAsync();

            lock (Lock)
            {
                if (currentUser.Answers.ContainsKey(questionId))
                {
                    return false;
                }

                currentUser.Answers.Add(questionId, isTimeout ? "Timeout" : answer);

                if (isCorrect)
                {
                    currentUser.Score++;
                }
            }

            await Clients.Caller.SendAsync("ShowScore", isCorrect, currentUser.Score);

            await RequestQuestion();

            return true;
        }

        private async Task FinishQuiz(string groupName)
        {
            if (!_groups.TryGetValue(groupName, out var group))
            {
                return;
            }
            var players = group.Users;

            if (!players.Any() || players.Any(p => !p.IsFinished))
            {
                return;
            }

            int highestScore = players.Max(p => p.Score);

            var winners = players.Where(p => p.Score == highestScore).ToList();

            if (winners.Count == 1)
            {
                var results = players
                    .OrderByDescending(p => p.Score)
                    .Select((p, index) => new
                    {
                        p.UserId,
                        p.Username,
                        Place = index + 1,
                        p.Score
                    })
                    .ToList();

                var quizId = players.First().QuizId;
                var quiz = await _db.Quizzes.FirstOrDefaultAsync(q => q.Id == quizId);

                if (quiz != null && quiz.EndDate > DateTime.UtcNow)
                {
                    quiz.EndDate = DateTime.UtcNow;
                    await _db.SaveChangesAsync();
                }

                await Clients.Group(groupName).SendAsync("QuizCompleted", new
                {
                    Results = results,
                    Winner = winners[0].Username
                });

                lock (Lock) 
                { 
                    _groups.Remove(groupName);
                }
                return;
            }

            var tieQuizId = players.First().QuizId;

            var answeredByWinners = winners.SelectMany(w => w.Answers.Keys).ToList();

            bool hasBreak = await _db.Questions.AnyAsync(q => q.QuizId == tieQuizId && q.IsAdditional && !answeredByWinners.Contains(q.Id));

            if (!hasBreak)
            {
                var tieQuiz = await _db.Quizzes.FirstOrDefaultAsync(q => q.Id == tieQuizId);

                if (tieQuiz != null && tieQuiz.EndDate > DateTime.UtcNow)
                {
                    tieQuiz.EndDate = DateTime.UtcNow;
                    await _db.SaveChangesAsync();
                }

                await Clients.Group(groupName).SendAsync("QuizCompleted", new
                {
                    Results = players.OrderByDescending(p => p.Score).Select((p, i) => new { p.UserId, p.Username, Place = i + 1, p.Score }).ToList(),
                    Winners = winners.Select(p => new { p.UserId, p.Username, p.Score }).ToList()
                });

                lock (Lock) 
                {
                    _groups.Remove(groupName);
                }
                return;
            }

            foreach (var player in winners)
            {
                player.IsFinished = false;
            }

            await Clients.Group(groupName).SendAsync("NewGameStartedForWinners", new
            {
                Players = winners.Select(p => new
                {
                    p.Username,
                    p.Score
                })
            });
        }

        public async Task RequestQuestionForWinners()
        {
            var userId = Context.UserIdentifier;

            if (string.IsNullOrEmpty(userId))
            {
                await Clients.Caller.SendAsync("QuestionError", "You must log in first.");
                return;
            }

            Player? player = null;

            lock (Lock)
            {
                foreach (var group in _groups.Values)
                {
                    player = group.Users.FirstOrDefault(p => p.UserId == userId && p.ConnectionID == Context.ConnectionId);

                    if (player != null)
                    {
                        break;
                    }
                }
            }

            if (player == null)
            {
                await Clients.Caller.SendAsync("QuestionError", "You have not joined a quiz.");
                return;
            }

            if (player.IsFinished)
            {
                await Clients.Caller.SendAsync("QuestionError", "You have already finished the quiz.");
                return;
            }

            var answeredQuestionIds = player.Answers.Keys.ToList();

            var question = await _db.Questions.Include(q => q.QuestionOptions).Where(q => q.QuizId == player.QuizId && q.IsAdditional && !answeredQuestionIds.Contains(q.Id)).OrderBy(q => q.Id).FirstOrDefaultAsync();

            if (question == null)
            {
                lock (Lock)
                {
                    player.IsFinished = true;
                }
                await FinishQuiz(player.GroupName);
                await Clients.Caller.SendAsync("WaitingForOthers");
                return;
            }

            lock (Lock)
            {
                player.CurrentQuestion = question.Id;
            }

            await Clients.Caller.SendAsync("ReceiveQuestion", new
            {
                question.Id,
                question.Text,
                question.Time,
                question.Type,
                Options = question.QuestionOptions
                    .Select(o => o.OptionText)
                    .ToList()
            });
        }
    }
}
