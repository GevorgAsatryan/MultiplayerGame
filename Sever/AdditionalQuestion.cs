using Sever.Enums;

namespace Sever
{

    public class AdditionalQuestion
    {
        public int Id { get; set; }

        public int QuizId { get; set; }
        public Quiz Quiz { get; set; }

        public string Text { get; set; }

        public string Correct { get; set; }

        public int Time { get; set; }

        public QuestionType Type { get; set; }

        public ICollection<QuestionOption> Options { get; set; }
            = new List<QuestionOption>();
    }
    
}
