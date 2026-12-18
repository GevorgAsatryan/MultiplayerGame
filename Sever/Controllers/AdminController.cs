using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Sever.Enums;
using Sever.Services;
using Microsoft.EntityFrameworkCore;
using Sever.Models;

namespace Sever.Controllers
{
    [ApiController]
    [Route("[controller]")]
    public class AdminController : ControllerBase
    {
        private readonly MultiplayerGameDbContext _context;
        private readonly UserManager<ApplicationUser> _userManager;
        private readonly JwtTokenService _jwtTokenService;
        public AdminController(MultiplayerGameDbContext context, UserManager<ApplicationUser> userManager, JwtTokenService jwtTokenService)
        {
            _context = context;
            _userManager = userManager;
            _jwtTokenService = jwtTokenService;
        }

        [HttpGet("Register")]
        public async Task<IActionResult> Register([FromQuery] GetAdminRegisterRequestModel model)
        {
            var user = new ApplicationUser
            {
                UserName = model.Username,
                Email = model.Email
            };

            var result = await _userManager.CreateAsync(user, model.Password);

            if (!result.Succeeded)
            {
                return BadRequest(result.Errors.Select(e => e.Description));
            }

            var roleResult = await _userManager.AddToRoleAsync(user, "Admin");

            if (!roleResult.Succeeded)
            {
                await _userManager.DeleteAsync(user);

                return BadRequest(roleResult.Errors.Select(e => e.Description));
            }

            return Ok(new
            {
                Message = "Admin registered successfully."
            });
        }

        [HttpGet("Login")]
        public async Task<IActionResult> Login([FromQuery] GetAdminLoginRequestModel model)
        {
            var user = await _userManager.FindByEmailAsync(model.Email);

            if (user == null)
            {
                return Unauthorized(new
                {
                    Message = "Invalid email or password."
                });
            }

            var passwordValid = await _userManager.CheckPasswordAsync(user, model.Password);

            if (!passwordValid)
            {
                return Unauthorized(new
                {
                    Message = "Invalid email or password."
                });
            }

            var isAdmin = await _userManager.IsInRoleAsync(user, "Admin");

            if (!isAdmin)
            {
                return Forbid();
            }

            var roles = await _userManager.GetRolesAsync(user);

            var token = _jwtTokenService.GenerateToken(user, roles);

            return Ok(new
            {
                Message = "Login successful.",
                Token = token,
                ExpiresIn = 3600
            });
        }

        [Authorize(Roles = "Admin")]
        [HttpGet("Quizzes")]
        public async Task<IActionResult> CreateQuiz([FromQuery] CreateQuizRequestModel model)
        {
            var quiz = new Quiz
            {
                Topic = model.Topic,
                RegistrationDate = model.RegistrationDate,
                StartDate = model.StartDate,
                EndDate = model.EndDate
            };

            _context.Quizzes.Add(quiz);

            await _context.SaveChangesAsync();

            return Ok(new
            {
                Message = "Quiz created successfully.",
                QuizId = quiz.Id
            });
        }

        [Authorize(Roles = "Admin")]
        [HttpPost("Quizzes/{quizId}/Questions")]
        public async Task<IActionResult> AddQuestion(int quizId, [FromBody] CreateQuestionRequestModel model)
        {
            var quiz = await _context.Quizzes.FirstOrDefaultAsync(q => q.Id == quizId);

            if (quiz == null)
            {
                return NotFound(new
                {
                    Message = "Quiz not found."
                });
            }

            var question = new Question
            {
                QuizId = quizId,
                Text = model.Text,
                Type = model.Type,
                Correct = model.Correct,
                Time = model.Time,
                IsAdditional = model.IsAdditional
            };

            if (model.Type == QuestionType.MultipleChoice)
            {
                if (model.Options == null || !model.Options.Contains(model.Correct))
                {
                    return BadRequest(new
                    {
                        Message = "The correct answer must be one of the provided options."
                    });
                }

                question.QuestionOptions = model.Options
                    .Select(option => new QuestionOption
                    {
                        OptionText = option
                    })
                    .ToList();
            }
            else if (model.Type == QuestionType.TextAnswer)
            {
                question.QuestionOptions = new List<QuestionOption>();
            }

            _context.Questions.Add(question);

            await _context.SaveChangesAsync();

            return Ok(new
            {
                Message = "Question added successfully.",
                QuestionId = question.Id,
                QuizId = quizId
            });
        }

        [Authorize(Roles = "Admin")]
        [HttpGet("Quizzes/{quizId}")]
        public async Task<IActionResult> GetQuiz(int quizId)
        {
            var quiz = await _context.Quizzes.Include(q => q.Questions).ThenInclude(q => q.QuestionOptions).FirstOrDefaultAsync(q => q.Id == quizId);

            if (quiz == null)
            {
                return NotFound(new
                {
                    Message = "Quiz not found."
                });
            }

            return Ok(quiz);
        }

        [Authorize(Roles = "Admin")]
        [HttpPut("Quizzes/{quizId}")]
        public async Task<IActionResult> UpdateQuiz(int quizId, [FromBody] CreateQuizRequestModel model)
        {
            var quiz = await _context.Quizzes.FirstOrDefaultAsync(q => q.Id == quizId);

            if (quiz == null)
            {
                return NotFound(new
                {
                    Message = "Quiz not found."
                });
            }

            quiz.Topic = model.Topic;
            quiz.StartDate = model.StartDate;
            quiz.EndDate = model.EndDate;

            if (quiz.EndDate > DateTime.UtcNow)
            {
                await _context.SaveChangesAsync();
            }

            return Ok(new
            {
                Message = "Quiz updated successfully."
            });
        }

        [Authorize(Roles = "Admin")]
        [HttpPut("Questions/{questionId}")]
        public async Task<IActionResult> UpdateQuestion(int questionId, [FromBody] CreateQuestionRequestModel model)
        {
            var question = await _context.Questions.Include(q => q.QuestionOptions).FirstOrDefaultAsync(q => q.Id == questionId);

            if (question == null)
            {
                return NotFound(new
                {
                    Message = "Question not found."
                });
            }

            if (model.Type == QuestionType.MultipleChoice)
            {
                if (model.Options == null || model.Options.Count < 2 || !model.Options.Contains(model.Correct))
                {
                    return BadRequest(new
                    {
                        Message = "Provide at least two options, including the correct answer."
                    });
                }
            }
            else if (model.Type == QuestionType.TextAnswer)
            {
                if (string.IsNullOrWhiteSpace(model.Correct))
                {
                    return BadRequest(new
                    {
                        Message = "The correct answer is required."
                    });
                }
            }

            question.Text = model.Text;
            question.Type = model.Type;
            question.Correct = model.Correct;
            question.Time = model.Time;
            question.Time = model.Time;
            question.IsAdditional = model.IsAdditional;

            _context.QuestionOptions.RemoveRange(question.QuestionOptions);

            if (model.Type == QuestionType.MultipleChoice)
            {
                question.QuestionOptions = model.Options!
                    .Select(option => new QuestionOption
                    {
                        OptionText = option
                    })
                    .ToList();
            }
            else
            {
                question.QuestionOptions = new List<QuestionOption>();
            }


            await _context.SaveChangesAsync();

            return Ok(new
            {
                Message = "Question updated successfully."
            });
        }

        [Authorize(Roles = "Admin")]
        [HttpDelete("Questions/{questionId}")]
        public async Task<IActionResult> DeleteQuestion(int questionId)
        {
            var question = await _context.Questions.FirstOrDefaultAsync(q => q.Id == questionId);

            if (question == null)
            {
                return NotFound(new
                {
                    Message = "Question not found."
                });
            }

            var quiz = await _context.Quizzes.FirstOrDefaultAsync(q => q.Id == question.QuizId);

            try
            {
                if (quiz.EndDate > DateTime.UtcNow)
                {
                    _context.Questions.Remove(question);
                    await _context.SaveChangesAsync();
                }
            }
            catch (DbUpdateException ex)
            {
                Console.WriteLine(ex.InnerException?.Message);
                throw;
            }

            return Ok(new
            {
                Message = "Question deleted successfully."
            });
        }

        [Authorize(Roles = "Admin")]
        [HttpDelete("Quizzes/{quizId}")]
        public async Task<IActionResult> DeleteQuiz(int quizId)
        {
            var quiz = await _context.Quizzes.FirstOrDefaultAsync(q => q.Id == quizId);

            if (quiz == null)
            {
                return NotFound(new
                {
                    Message = "Quiz not found."
                });
            }

            try
            {
                if (quiz.EndDate > DateTime.UtcNow)
                {
                    _context.Quizzes.Remove(quiz);
                    await _context.SaveChangesAsync();
                }
               

               
            }
            catch (DbUpdateException ex)
            {
                Console.WriteLine(ex.InnerException?.Message);
                throw;
            }

            return Ok(new
            {
                Message = "Quiz deleted successfully."
            });
        }

        [HttpGet("quizzes/{quizId}/results")]
        [Authorize(Roles = "Admin")]
        public async Task<IActionResult> GetResults(int quizId)
        {
            var quiz = await _context.Quizzes.FirstOrDefaultAsync(q => q.Id == quizId);

            if (quiz == null)
            {
                return NotFound(new
                {
                    Message = "Quiz not found."
                });
            }

            var results = await _context.QuizAnswers
                .Where(a => a.QuizId == quizId)
                .Include(a => a.User)
                .Include(a => a.Question)
                .GroupBy(a => new
                {
                    a.UserId,
                    a.User.UserName
                })
                .Select(g => new
                {
                    UserId = g.Key.UserId,
                    Username = g.Key.UserName,
                    Score = g.Count(a => a.IsCorrect),
                    TotalAnswered = g.Count(),
                    CorrectAnswers = g.Count(a => a.IsCorrect),
                    IncorrectAnswers = g.Count(a => !a.IsCorrect && !a.IsTimeout),
                    Timeouts = g.Count(a => a.IsTimeout),

                    Answers = g.Select(a => new
                    {
                        QuestionId = a.QuestionId,
                        Question = a.Question.Text,
                        Answer = a.Answer,
                        IsCorrect = a.IsCorrect,
                        IsTimeout = a.IsTimeout,
                        SubmittedAt = a.SubmittedAt
                    }).ToList()
                })
                .OrderByDescending(r => r.Score)
                .ToListAsync();

            return Ok(new
            {
                QuizId = quiz.Id,
                Topic = quiz.Topic,
                Results = results
            });
        }

    }
}
