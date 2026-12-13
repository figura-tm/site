document.addEventListener('DOMContentLoaded', async function() {
    const urlParams = new URLSearchParams(window.location.search);
    const devId = urlParams.get('devId');

    if (!devId) {
        console.error('No developer ID specified in URL');
        return;
    }

    try {
        const [devsConfig, gamesConfig, tagsConfig] = await Promise.all([
            fetch('json/devs_config.json').then(res => res.json()),
            fetch('json/games_config.json').then(res => res.json()),
            fetch('json/tags_config.json').then(res => res.json())
        ]);

        const devData = devsConfig[devId];
        if (!devData) {
            console.error(`Developer with ID ${devId} not found`);
            return;
        }

        
        function darkenColor(color, percent) {
            
            if (typeof color !== 'string' || color.includes('gradient')) return color;
            
            try {
                
                const tempEl = document.createElement('div');
                tempEl.style.color = color;
                document.body.appendChild(tempEl);
                
                
                const computed = getComputedStyle(tempEl).color;
                document.body.removeChild(tempEl);
                
                
                const parts = computed.match(/\d+/g).map(Number);
                if (!parts || parts.length < 3) return color;
                
                const [r, g, b] = parts;
                const a = parts.length > 3 ? parts[3] : 1;
                
                
                const amt = Math.round(2.55);
                const newR = Math.max(0, r - amt);
                const newG = Math.max(0, g - amt);
                const newB = Math.max(0, b - amt);
                
                return a === 1 
                    ? `rgb(${newR}, ${newG}, ${newB})`
                    : `rgba(${newR}, ${newG}, ${newB}, ${a})`;
            } catch (e) {
                console.error('Error processing color:', e);
                return color;
            }
        }

        
        const bgColor = devData.bg || '#000000';
        const darkerBgColor = darkenColor(bgColor, 30); 
        
        
        document.body.style.backgroundColor = darkerBgColor;
        document.querySelector('.dev-container').style.backgroundColor = darkerBgColor;
        
        
        if (bgColor.includes('gradient')) {
            document.body.style.background = bgColor;
            document.querySelector('.dev-container').style.background = bgColor;
        }

        
        
        const logoImg = document.querySelector('.logo-dev');
        const devNameEl = document.querySelector('.dev-name');
        document.title = `Р Р°Р·СЂР°Р±РѕС‚С‡РёРє ${devData.name.toUpperCase()}`;
        logoImg.src = `assets/pages/devs/${devId}/logos/${devData.logo || ''}`;
        logoImg.alt = ``;
        devNameEl.textContent = devData.name;

        
        const bannerContainer = document.querySelector('.banner-container');
        const bannerMediaContainer = document.createElement('div');
        bannerMediaContainer.className = 'banner-media';

        
        if (devData.banner) {
            const isVideoBanner = devData.banner.endsWith('.mp4');
            const bannerContainer = document.querySelector('.banner-container');
            
            if (isVideoBanner) {
                
                const videoBanner = document.createElement('video');
                videoBanner.className = 'banner-video';
                videoBanner.autoplay = true;
                videoBanner.loop = true;
                videoBanner.muted = true;
                videoBanner.playsInline = true;
                videoBanner.innerHTML = `<source src="${devData.banner}" type="video/mp4">`;
                bannerContainer.appendChild(videoBanner);
                
                
                videoBanner.style.width = '100%';
                videoBanner.style.height = '100%';
                videoBanner.style.objectFit = 'cover';
            } else {
                
                const imgBanner = document.createElement('img');
                imgBanner.src = devData.banner;
                imgBanner.className = 'banner-img';
                imgBanner.alt = ``;
                bannerContainer.appendChild(imgBanner);
            }
        }
        

        
        const descriptionEl = document.querySelector('.description');
        if (devData.description) {
            descriptionEl.innerHTML = devData.description;
        } else {
            descriptionEl.style.display = 'none';
        }

        
        const contactsContainer = document.querySelector('.contacts');
        if (devData.contacts && devData.contacts.length > 0) {
            contactsContainer.innerHTML = '';
            devData.contacts.forEach(contact => {
                const contactLink = document.createElement('a');
                contactLink.href = contact;
                contactLink.target = '_blank';
                contactLink.rel = 'noopener noreferrer';
                contactLink.className = 'shake';

                let iconClass;
                if (contact.includes('t.me')) iconClass = 'fab fa-telegram';
                else if (contact.includes('discord.gg')) iconClass = 'fab fa-discord';
                else if (contact.includes('youtube.com')) iconClass = 'fab fa-youtube';
                else iconClass = 'fas fa-link';

                contactLink.innerHTML = `<i class="${iconClass}"></i>`;
                contactsContainer.appendChild(contactLink);
            });
        } else {
            contactsContainer.style.display = 'none';
        }

        
        const screensContainer = document.querySelector('.screens-container');
        const screensTrack = document.querySelector('.screens-track');
        if (devData.screens && devData.screens.length > 0) {
        screensTrack.innerHTML = '';
        devData.screens.forEach((screen, index) => {
            const img = document.createElement('img');
            img.src = screen.startsWith('http') || screen.startsWith('/')
                ? screen
                : `assets/pages/devs/${devId}/screenshots/${screen}`;
            img.alt = ``;
            img.className = 'screen';
            
            setTimeout(() => {
                img.classList.add('show', 'fade-in-screen');
            }, index * 150); 
            screensTrack.appendChild(img);
        });
        
        screensTrack.innerHTML += screensTrack.innerHTML;

        
        document.querySelectorAll('.screen').forEach(screen => {
            screen.addEventListener('mouseenter', () => {
                screen.style.transform = 'scale(1.08)';
                screen.style.zIndex = '10';
                screen.style.boxShadow = '0 15px 30px rgba(0, 0, 0, 0.5)';
            });
            screen.addEventListener('mouseleave', () => {
                screen.style.transform = 'scale(1)';
                screen.style.zIndex = '1';
                screen.style.boxShadow = '0 5px 15px rgba(0, 0, 0, 0.3)';
            });
        });
    } else {
        screensContainer.style.display = 'none';
    }

        
        const dataEl = document.querySelector('.data');
        
        dataEl.textContent = devData.data
            ? dataEl.style.textAlign = 'right'
            : dataEl.style.textAlign = 'center';
        dataEl.textContent = devData.data 
            ? `*Р”Р°РЅРЅС‹Рµ ${devData.data} РіРѕРґР°` 
            : '';

        
        const gamesTitle = document.querySelector('.games-title');
        const gamesContainer = document.querySelector('.games-container');
        const gamesSection = document.querySelector('.games-section');
        const jointGames = Object.entries(gamesConfig)
            .filter(([_, game]) => game.dev.includes(devId))
            .map(([id, game]) => ({ id, ...game }));
        
        if (jointGames.length > 0 && devData.name != "Mijaster Studios") {
            gamesTitle.textContent = `РЎРѕРІРјРµСЃС‚РЅС‹Рµ РёРіСЂС‹ СЃ MIJASTER STUDIOS`;
            gamesContainer.innerHTML = '';
            
            jointGames.forEach((game, index) => {
                const gameCard = document.createElement('a');
                gameCard.className = `game scale-in anim-delay-${index + 3}`;
                gameCard.href = `game.html?gameId=${game.id}`;
                
                const posterImg = document.createElement('img');
                posterImg.src = `assets/pages/games/${game.id}/poster.png`;
                posterImg.className = 'poster';
                posterImg.alt = '';
                gameCard.appendChild(posterImg);
                
                
                const overlay = document.createElement('div');
                overlay.className = 'overlay';
                gameCard.appendChild(overlay);
                
                const nameEl = document.createElement('p');
                nameEl.className = 'name';
                nameEl.textContent = game.name;
                gameCard.appendChild(nameEl);
                
                
                if (game.tags && game.tags.length > 0) {
                    const tagsList = document.createElement('ul');
                    tagsList.className = 'tags';
                    
                    game.tags.forEach((tagId, tagIndex) => {
                        const tagData = tagsConfig[tagId];
                        if (tagData) {
                            const tagItem = document.createElement('li');
                            tagItem.className = `tag-bounce anim-delay-${tagIndex + 4}`;
                            tagItem.innerHTML = `<i class="fas fa-${tagData.icon}"></i><p>${tagData.name}</p>`;
                            tagsList.appendChild(tagItem);
                        }
                    });
                    gameCard.appendChild(tagsList);
                }
                
                gamesContainer.appendChild(gameCard);
            });
        } else {
            gamesSection.style.display = 'none';
        }
    } catch (error) {
        console.error('Error loading data:', error);
        document.querySelector('.data').textContent = '*РћС€РёР±РєР° Р·Р°РіСЂСѓР·РєРё РґР°РЅРЅС‹С…';
    }
});
