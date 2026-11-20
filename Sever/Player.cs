namespace Sever
{
    public class Player
    {
        public int Score = 0;
        public string Username { get; set; }
        public Dictionary<int, string> Answers { get; set; }
        public int CurrentQuestion = 0;
        public bool HasPair = false;
        public string ConnectionID { get; set; }
        public string? GroupName { get; set; }
        public bool HasFinished => IsLost || IsWon;
        public bool IsLost = false;
        public bool IsWon = false;
        public Player(string username)
        {
            Username = username;
            Answers = new Dictionary<int, string>();
        }
    }
}
