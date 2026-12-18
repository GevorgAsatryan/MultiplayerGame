namespace Sever
{
    public class Players
    {
        public List<Player> Users { get; set; } = new();
      
        public Question? CurrentQuestion { get; set; }

        public bool IsQuestionActive { get; set; }

        public int QuestionNumber { get; set; }
    }
}
