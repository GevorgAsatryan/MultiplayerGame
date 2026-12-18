using System.ComponentModel.DataAnnotations.Schema;
using System.Text.Json.Serialization;
using Sever.Enums;

namespace Sever
{
    public class Question
    {
        public int Id { get; set; }

        public int QuizId { get; set; }

        [JsonIgnore]
        public Quiz Quiz { get; set; }

        public string Text { get; set; }

        public string Correct { get; set; }

        public int Time { get; set; }

        public QuestionType Type { get; set; }
        public bool IsAdditional { get; set; } = false;

        [JsonIgnore]
        public List<QuestionOption> QuestionOptions { get; set; } = new();

        [NotMapped]
        public List<string> Options => QuestionOptions.ConvertAll(o => o.OptionText);
    }
}
