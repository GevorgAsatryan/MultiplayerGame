namespace Sever
{
    public class QuizGroupMember
    {
        public int QuizId { get; set; }
        public Quiz Quiz { get; set; }
        public string UserId { get; set; }
        public ApplicationUser User { get; set; }
    }
}
