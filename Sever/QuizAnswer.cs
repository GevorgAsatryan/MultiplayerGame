namespace Sever
{
    public class QuizAnswer
    {
        public int Id { get; set; }

        public string UserId { get; set; }
        public ApplicationUser User { get; set; }

        public int QuizId { get; set; }
        public Quiz Quiz { get; set; }

        public int QuestionId { get; set; }
        public Question Question { get; set; }

        public string? Answer { get; set; }

        public bool IsCorrect { get; set; }

        public bool IsTimeout { get; set; }

        public DateTime SubmittedAt { get; set; }
    }
}
