using System.ComponentModel.DataAnnotations;

namespace Sever.Models
{
    public class RegisterUserRequestModel
    {
        [Required]
        [StringLength(30, MinimumLength = 3)]
        public string Username { get; set; }

        [Required]
        [EmailAddress]
        public string Email { get; set; }

        [Required]
        [MinLength(6)]
        public string Password { get; set; }
    }
}
