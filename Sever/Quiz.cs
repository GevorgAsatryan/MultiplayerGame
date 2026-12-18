namespace Sever
{
    public class Quiz
    {
        public int Id { get; set; }
        public string Topic { get; set; }
        public List<Question> Questions { get; set; } = new();
        public DateTime RegistrationDate { get; set; }
        public DateTime StartDate { get; set; }
        public DateTime EndDate { get; set; }
    }
}
