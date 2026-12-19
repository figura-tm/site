document.addEventListener("DOMContentLoaded", () => {
    const moreButtons = document.querySelectorAll(".more");

    moreButtons.forEach(button => {
        button.addEventListener("click", (event) => {
            event.preventDefault(); 
            const gameId = button.id; 
            window.location.href = `game.html?gameId=${gameId}`; 
        });
    });
});