async function initGamesDropdown() {
    try {
        const response = await fetch('json/games.json');
        if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
        const gamesConfig = await response.json();
        const dropdown = document.querySelector('.games-dropdown');

        if (dropdown) {
            dropdown.innerHTML = '';
            const gamesList = document.createElement('div');
            gamesList.className = 'games-dropdown-list';

            const now = Date.now();

            for (const [gameId, gameData] of Object.entries(gamesConfig.projects)) {
                if (!gameData.visible || gameId.startsWith('!secret')) continue;

                const revealTimestamp = parseAsMskTime(gameData.revealDate);
                if (!isNaN(revealTimestamp) && revealTimestamp > now) continue;

                const gameItem = document.createElement('a');
                gameItem.href = `game-single.html?id=${gameId}`;
                gameItem.className = 'game-dropdown-item';

                let nameText = gameData.name;
                if (gameData.status) {
                    nameText += " " + gameData.status;
                }

                let content = `<span class="game-name">${nameText}</span>`;

                gameItem.innerHTML = content;
                gamesList.appendChild(gameItem);
            }

            dropdown.appendChild(gamesList);
        }

        const gamesLink = document.querySelector('.has-dropdown > a');
        const hasDropdown = document.querySelector('.has-dropdown');

        if (!gamesLink || !hasDropdown) return;

        function handleDropdown() {
            const isMobile = window.innerWidth <= 992;

            if (isMobile) {
                gamesLink.removeEventListener('click', preventClick);
                gamesLink.addEventListener('click', handleMobileClick);
                hasDropdown.classList.remove('hover');
            } else {
                gamesLink.removeEventListener('click', handleMobileClick);
                gamesLink.addEventListener('click', preventClick);
                setupHoverEffect();
            }
        }

        function preventClick(e) {
            e.preventDefault();
        }

        function handleMobileClick(e) {
            e.preventDefault();
            hasDropdown.classList.toggle('active');
        }

        function setupHoverEffect() {
            hasDropdown.addEventListener('mouseenter', () => {
                hasDropdown.classList.add('hover');
            });
            hasDropdown.addEventListener('mouseleave', () => {
                hasDropdown.classList.remove('hover');
            });
        }

        handleDropdown();
        window.addEventListener('resize', handleDropdown);
    } catch (error) {
        console.error('Error loading games config:', error);
    }
}

function parseAsMskTime(isoString) {
    if (typeof isoString !== 'string') return NaN;
    const clean = isoString.trim();
    const simpleDate = clean.match(/^(\d{1,2})\.(\d{1,2})\.(\d{4})(?:\s+(\d{1,2}):(\d{2}))?$/);
    if (simpleDate) {
        const [, dayText, monthText, yearText, hoursText = '0', minutesText = '0'] = simpleDate;
        const day = Number(dayText);
        const month = Number(monthText);
        const year = Number(yearText);
        const hours = Number(hoursText);
        const minutes = Number(minutesText);
        const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();
        if (month < 1 || month > 12 || day < 1 || day > daysInMonth || hours > 23 || minutes > 59) return NaN;
        return Date.UTC(year, month - 1, day, hours - 3, minutes);
    }

    const legacyDate = clean.match(/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})/);
    if (!legacyDate) return NaN;
    const [, yearText, monthText, dayText, hoursText, minutesText, secondsText] = legacyDate;
    const year = Number(yearText);
    const month = Number(monthText);
    const day = Number(dayText);
    const hours = Number(hoursText);
    const minutes = Number(minutesText);
    const seconds = Number(secondsText);
    const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();
    if (month < 1 || month > 12 || day < 1 || day > daysInMonth || hours > 23 || minutes > 59 || seconds > 59) return NaN;
    return Date.UTC(year, month - 1, day, hours - 3, minutes, seconds);
}

document.addEventListener('DOMContentLoaded', initGamesDropdown);