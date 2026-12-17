using System.ComponentModel.DataAnnotations;

namespace Sever
{
    public class GetAdminLoginRequestModel
    {
        [Required]
        public string Email { get; set; }

        [Required]
        public string Password { get; set; }
    }
}
