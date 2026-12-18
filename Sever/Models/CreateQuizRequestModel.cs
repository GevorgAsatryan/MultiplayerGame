using System.ComponentModel.DataAnnotations;

namespace Sever.Models
{
    public class CreateQuizRequestModel
    {
        [Required]
        public string Topic { get; set; }
        [Required]
        public DateTime StartDate { get; set; }
        [Required]
        public DateTime EndDate { get; set; }
        [Required]
        public DateTime RegistrationDate { get; set; }
    }
}
