using Sever.Enums;
using System.ComponentModel.DataAnnotations;

namespace Sever.Models
{
    public class CreateQuestionRequestModel
    {
        [Required]
        public string Text { get; set; }

        [Required]
        public QuestionType Type { get; set; }

        public List<string> Options { get; set; }

        [Required]
        public bool IsAdditional { get; set; }

        [Required]
        public string Correct { get; set; }

        [Required]
        public int Time { get; set; }
    }
}
