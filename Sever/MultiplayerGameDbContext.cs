using Microsoft.AspNetCore.Identity.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore;


namespace Sever
{
    public class MultiplayerGameDbContext
     : IdentityDbContext<ApplicationUser>
    {
        public MultiplayerGameDbContext(
            DbContextOptions<MultiplayerGameDbContext> options)
            : base(options)
        {
        }

        public DbSet<Quiz> Quizzes { get; set; }

        public DbSet<Question> Questions { get; set; }

        public DbSet<QuestionOption> QuestionOptions { get; set; }

        public DbSet<QuizGroup> QuizGroups { get; set; }

        public DbSet<QuizGroupMember> QuizGroupMembers { get; set; }

        public DbSet<QuizAnswer> QuizAnswers { get; set; }

        protected override void OnModelCreating(ModelBuilder modelBuilder)
        {
            base.OnModelCreating(modelBuilder);

            modelBuilder.Entity<Quiz>()
                .HasMany(q => q.Questions)
                .WithOne(q => q.Quiz)
                .HasForeignKey(q => q.QuizId)
                .OnDelete(DeleteBehavior.Cascade);

            modelBuilder.Entity<Question>()
                .HasMany(q => q.QuestionOptions)
                .WithOne()
                .HasForeignKey(o => o.QuestionId)
                .OnDelete(DeleteBehavior.Cascade);

            modelBuilder.Entity<QuizGroup>()
                .HasOne(g => g.Quiz)
                .WithOne()
                .HasForeignKey<QuizGroup>(g => g.QuizId)
                .OnDelete(DeleteBehavior.Cascade);

            modelBuilder.Entity<QuizGroup>()
                .HasIndex(g => g.QuizId)
                .IsUnique();

            modelBuilder.Entity<QuizGroupMember>()
     .HasKey(m => new { m.QuizId, m.UserId });

            modelBuilder.Entity<QuizGroupMember>()
                .HasOne(m => m.Quiz)
                .WithMany()
                .HasForeignKey(m => m.QuizId)
                .OnDelete(DeleteBehavior.Cascade);

            modelBuilder.Entity<QuizGroupMember>()
                .HasOne(m => m.User)
                .WithMany()
                .HasForeignKey(m => m.UserId)
                .OnDelete(DeleteBehavior.Cascade);

            modelBuilder.Entity<QuizAnswer>()
                .HasOne(a => a.User)
                .WithMany()
                .HasForeignKey(a => a.UserId)
                .OnDelete(DeleteBehavior.Restrict);

            modelBuilder.Entity<QuizAnswer>()
                .HasOne(a => a.Quiz)
                .WithMany()
                .HasForeignKey(a => a.QuizId)
                .OnDelete(DeleteBehavior.NoAction);

            modelBuilder.Entity<QuizAnswer>()
                .HasOne(a => a.Question)
                .WithMany()
                .HasForeignKey(a => a.QuestionId)
                .OnDelete(DeleteBehavior.NoAction);

            modelBuilder.Entity<QuizAnswer>()
                .HasIndex(a => new
                {
                    a.UserId,
                    a.QuizId,
                    a.QuestionId
                })
                .IsUnique();
        }
    }
}
