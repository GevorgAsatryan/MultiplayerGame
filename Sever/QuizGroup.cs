namespace Sever
{
    public class QuizGroup
    {
        public int Id { get; set; }

        public string Name { get; set; }

        public int QuizId { get; set; }

        public Quiz Quiz { get; set; }

        public List<QuizGroupMember> Members { get; set; } = new();
    }
}
