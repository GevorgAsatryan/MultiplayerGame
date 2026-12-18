using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Sever.Services;
using Microsoft.EntityFrameworkCore;
using Sever.Models;

namespace Sever.Controllers
{
    public class UserController : ControllerBase
    {
        private readonly MultiplayerGameDbContext _context;
        private readonly UserManager<ApplicationUser> _userManager;
        private readonly JwtTokenService _jwtTokenService;
        public UserController(MultiplayerGameDbContext context, UserManager<ApplicationUser> userManager, JwtTokenService jwtTokenService)
        {
            _context = context;
            _userManager = userManager;
            _jwtTokenService = jwtTokenService;
        }

        [HttpPost("Register")]
        public async Task<IActionResult> Register([FromBody] RegisterUserRequestModel model)
        {
            if (!ModelState.IsValid)
                return BadRequest(ModelState);

            var existingUser = await _userManager.FindByNameAsync(
                model.Username);

            if (existingUser != null)
                return BadRequest(new { Message = "Username already exists." });

            var user = new ApplicationUser
            {
                UserName = model.Username,
                Email = model.Email
            };

            var result = await _userManager.CreateAsync(
                user, model.Password);

            if (!result.Succeeded)
            {
                return BadRequest(new
                {
                    Errors = result.Errors.Select(e => e.Description)
                });
            }

            var roleResult = await _userManager.AddToRoleAsync(
                user, "User");

            if (!roleResult.Succeeded)
            {
                await _userManager.DeleteAsync(user);

                return BadRequest(new
                {
                    Errors = roleResult.Errors.Select(e => e.Description)
                });
            }

            return Ok(new
            {
                Message = "Registration successful."
            });
        }

        [HttpPost("Login")]
        public async Task<IActionResult> Login([FromBody] LoginUserRequest model)
        {
            var user = await _userManager.FindByEmailAsync(model.Email);

            if (user == null)
            {
                return Unauthorized(new
                {
                    Message = "Invalid email or password."
                });
            }

            var passwordValid = await _userManager.CheckPasswordAsync(
                user, model.Password);

            if (!passwordValid)
            {
                return Unauthorized(new
                {
                    Message = "Invalid email or password."
                });
            }

            var roles = await _userManager.GetRolesAsync(user);

            if (!roles.Contains("User"))
            {
                return Unauthorized(new
                {
                    Message = "You do not have permission to log in as a player."
                });
            }

            var token = _jwtTokenService.GenerateToken(user, roles);

            return Ok(new
            {
                UserId = user.Id,
                Username = user.UserName,
                Email = user.Email,
                Token = token
            });
        }

        [Authorize(Roles = "User")]
        [HttpGet("Quizzes")]
        public async Task<IActionResult> GetAvailableQuizzes()
        {
            var quizzes = await _context.Quizzes
                .Where(g => g.EndDate > DateTime.UtcNow)
                .Select(g => new
                {
                    GroupId = g.Id,
                    QuizId = g.Id,
                    Topic = g.Topic,
                    RegistrationDate = g.RegistrationDate,
                    StartDate = g.StartDate,
                    EndDate = g.EndDate
                })
                .ToListAsync();

            return Ok(quizzes);
        }

        [Authorize(Roles = "User")]
        [HttpPost("JoinQuiz/{quizId:int}")]
        public async Task<IActionResult> JoinQuiz(int quizId)
        {
            var userId = _userManager.GetUserId(User);

            if (string.IsNullOrEmpty(userId))
            {
                return Unauthorized();
            }
            var quiz = await _context.Quizzes.FirstOrDefaultAsync(q => q.Id == quizId);

            if (quiz == null)
            {
                return NotFound(new
                {
                    Message = "Quiz not found."
                });
            }

            if (quiz.EndDate <= DateTime.UtcNow)
            {
                return BadRequest(new
                {
                    Message = "This quiz has already ended."
                });
            }

            if (quiz.RegistrationDate > DateTime.UtcNow)
            {
                return BadRequest(new
                {
                    Message = "Registration for this quiz has not started yet.",
                    RegistrationDate = quiz.RegistrationDate
                });
            }

            

            var alreadyJoined = await _context.QuizGroupMembers.AnyAsync(m => m.QuizId == quizId && m.UserId == userId);

            if (!alreadyJoined)
            {
                var member = new QuizGroupMember
                {
                    QuizId = quizId,
                    UserId = userId
                };

                _context.QuizGroupMembers.Add(member);
                await _context.SaveChangesAsync();
            }

            return Ok(new
            {
                Message = "Successfully joined the quiz.",
                GroupId = quiz.Id,
                QuizId = quiz.Id,
                GroupName = quiz.Id.ToString(),
                Topic = quiz.Topic,
                StartDate = quiz.StartDate,
                EndDate = quiz.EndDate
            });
        }
    }
}
