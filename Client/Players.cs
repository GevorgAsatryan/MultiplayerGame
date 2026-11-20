namespace Client
{
    public class Players
    {
        public Player Player1 { get; set; }
        public Player Player2 { get; set; }
        public Players(Player player1, Player player2)
        {
            Player1 = player1;
            Player2 = player2;
        }
    }
}
