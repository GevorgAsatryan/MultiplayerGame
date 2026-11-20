namespace Client
{
    public class User
    {
        public int Score = 0;
        public string Username{  get; set; }
        public Dictionary<int, string> Answers { get; set; }

        public int CurrentQuestion = 0;
        public User(string username)
        {
            Username = username;
            Answers = new Dictionary<int, string>();
        }
    }
}
