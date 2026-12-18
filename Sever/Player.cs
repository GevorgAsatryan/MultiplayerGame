namespace Sever
{
    public class Player
    {
        public string UserId { get; set; }
        public string Username { get; set; }

        public int QuizId { get; set; }
        public string GroupName { get; set; }
        public string ConnectionID { get; set; }

        public int Score { get; set; } = 0;

        public Dictionary<int, string> Answers { get; set; }
            = new Dictionary<int, string>();

        public int CurrentQuestion { get; set; }

        public bool IsFinished { get; set; } = false;
    }
}
