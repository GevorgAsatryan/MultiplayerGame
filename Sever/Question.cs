namespace Sever
{
    public class Question
    {
        public string Text { get; set; }

        public List<string> Options { get; set;  }

        public string Correct { get; set; }

        public Question(string text, List<string> options, string correct)
        {
            Text = text;
            Options = options;
            Correct = correct;
        }
    }
}
