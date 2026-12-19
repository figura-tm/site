document.addEventListener('DOMContentLoaded', () => {
  const urlParams = new URLSearchParams(window.location.search);
  const devId = urlParams.get('id');

  if (!devId) {
    document.getElementById('dev-name').textContent = 'Не найден';
    return;
  }

  if (devId != "figura") {
    document.getElementById('header-games').textContent = 'Совместные игры с Figura';
  }

  fetch('json/devs.json')
    .then(res => res.json())
    .then(data => {
      const dev = data[devId];
      if (!dev) {
        document.getElementById('dev-name').textContent = 'Не найден';
        return;
      }

      document.title = "Разработчик " + dev.name;

      const bannerEl = document.getElementById('dev-banner');
      if (dev.banner) {
        if (dev.banner.endsWith('.mp4')) {
          bannerEl.innerHTML = `
            <video autoplay muted loop playsinline>
              <source src="assets/pages/devs/${devId}/banners/${dev.banner}" type="video/mp4">
            </video>
          `;
        } else {
          bannerEl.style.backgroundImage = `url(assets/pages/devs/${devId}/banners/${dev.banner})`;
        }
      } else if (dev.bg) {
        if (dev.bg.startsWith('linear-gradient') || dev.bg.startsWith('#')) {
          bannerEl.style.background = dev.bg;
        } else {
          bannerEl.style.backgroundImage = `url(assets/pages/devs/${devId}/${dev.bg})`;
        }
      }

      document.getElementById('dev-name').textContent = dev.name;

      const logoEl = document.getElementById('dev-logo');
      logoEl.src = `assets/pages/devs/${devId}/logos/${dev.logo}`;
      logoEl.onerror = () => logoEl.style.display = 'none';

      const descriptionEl = document.getElementById('dev-description');
        const descriptionSection = document.querySelector('.dev-description-section');

        if (dev.description) {
        descriptionEl.innerHTML = dev.description;
        } else {
        descriptionSection.style.display = 'none';
        }

        const teamToggle = document.getElementById('dev-header-content');
        const teamMembers = document.getElementById('team-members');
        const members = Array.isArray(dev.members)
          ? dev.members.filter(member => member && typeof member.name === 'string' && member.name.trim())
          : [];

        if (members.length > 0) {
          teamMembers.replaceChildren();
          teamToggle.classList.add('has-team');
          teamToggle.setAttribute('role', 'button');
          teamToggle.setAttribute('tabindex', '0');
          teamToggle.setAttribute('aria-expanded', 'false');
          teamToggle.setAttribute('aria-controls', 'team-members');

          const setTeamMembersOpen = isOpen => {
            teamMembers.classList.toggle('is-open', isOpen);
            teamToggle.classList.toggle('is-expanded', isOpen);
            teamToggle.parentElement.classList.toggle('is-expanded', isOpen);
            teamToggle.setAttribute('aria-expanded', String(isOpen));
            teamMembers.setAttribute('aria-hidden', String(!isOpen));
          };

          const toggleTeamMembers = () => {
            setTeamMembersOpen(!teamMembers.classList.contains('is-open'));
          };

          teamToggle.addEventListener('click', toggleTeamMembers);
          document.addEventListener('click', event => {
            if (teamMembers.classList.contains('is-open') && !teamToggle.parentElement.contains(event.target)) {
              setTeamMembersOpen(false);
            }
          });
          teamToggle.addEventListener('keydown', event => {
            if (event.key === 'Enter' || event.key === ' ') {
              event.preventDefault();
              toggleTeamMembers();
            }
          });

          members.forEach(member => {
            const card = document.createElement('article');
            card.className = 'team-member-card';

            const avatar = document.createElement('div');
            avatar.className = 'team-member-avatar';
            const avatarFallbacks = getMemberAvatarFallbacks(member);
            const initials = member.name.trim()
              .split(/[\s_-]+/)
              .filter(Boolean)
              .slice(0, 2)
              .map(part => part.charAt(0).toUpperCase())
              .join('');
            let avatarFallbackIndex = 0;

            const image = document.createElement('img');
            image.src = `assets/pages/devs/${devId}/screenshots/members/${encodeURIComponent(member.name.trim())}.png`;
            image.alt = '';
            image.onerror = () => {
              if (avatarFallbackIndex < avatarFallbacks.length) {
                image.src = avatarFallbacks[avatarFallbackIndex++];
                return;
              }

              image.remove();
              avatar.classList.add('is-placeholder');
              avatar.textContent = initials;
            };
            avatar.appendChild(image);

            const identity = document.createElement('div');
            identity.className = 'team-member-identity';
            identity.appendChild(avatar);

            const details = document.createElement('div');
            details.className = 'team-member-details';

            const name = document.createElement('h3');
            name.className = 'team-member-name';
            name.textContent = member.name.trim();
            details.appendChild(name);

            if (typeof member.description === 'string' && member.description.trim()) {
              const description = document.createElement('p');
              description.className = 'team-member-description';
              description.textContent = member.description.trim();
              details.appendChild(description);
            }

            identity.appendChild(details);

            const contacts = Array.isArray(member.contacts)
              ? member.contacts.filter(contact => typeof contact === 'string' && contact.trim())
              : [];
            if (contacts.length > 0) {
              const contactList = document.createElement('div');
              contactList.className = 'team-member-contacts';

              contacts.forEach(link => {
                const contact = document.createElement('a');
                contact.className = 'team-member-contact';
                contact.href = link;
                contact.target = '_blank';
                contact.rel = 'noopener noreferrer';
                const platform = getPlatformInfo(link);
                contact.setAttribute('aria-label', `${member.name}: ${platform.label}`);

                const icon = document.createElement('i');
                icon.className = platform.iconClass;
                contact.appendChild(icon);
                contactList.appendChild(contact);
              });

              card.appendChild(contactList);
            }

            card.prepend(identity);
            teamMembers.appendChild(card);
          });

        }

      const contactsEl = document.getElementById('dev-contacts');
      if (dev.contacts && dev.contacts.length > 0) {
        contactsEl.classList.add('dev-contact-icons');

        dev.contacts.forEach(link => {
          const a = document.createElement('a');
          a.href = link;
          a.target = '_blank';
          a.rel = 'noopener noreferrer';
          a.classList.add('contact-icon');

          const icon = document.createElement('i');
          const { iconClass } = getPlatformInfo(link);

          icon.className = iconClass;
          a.appendChild(icon);
          contactsEl.appendChild(a);
        });
      } else {
        contactsEl.style.display = 'none';
      }

    })
    .catch(err => {
      console.error('Ошибка:', err);
      document.getElementById('dev-name').textContent = 'Ошибка';
    });

  function getPlatformInfo(url) {
    try {
      const hostname = new URL(url).hostname.replace('www.', '');

      switch (hostname) {
        case 't.me':           return { iconClass: 'fab fa-telegram-plane', label: 'Telegram' };
        case 'discord.gg':
        case 'discord.com':    return { iconClass: 'fab fa-discord', label: 'Discord' };
        case 'vk.com':         return { iconClass: 'fab fa-vk', label: 'VK' };
        case 'youtube.com':
        case 'youtu.be':       return { iconClass: 'fab fa-youtube', label: 'YouTube' };
        case 'twitter.com':
        case 'x.com':          return { iconClass: 'fab fa-x-twitter', label: 'X' };
        case 'instagram.com':  return { iconClass: 'fab fa-instagram', label: 'Instagram' };
        case 'github.com':     return { iconClass: 'fab fa-github', label: 'GitHub' };
        default:               return { iconClass: 'fas fa-link', label: 'Сайт' };
      }
    } catch {
      return { iconClass: 'fas fa-link', label: 'Сайт' };
    }
  }

  function getMemberAvatarFallbacks(member) {
    const contacts = Array.isArray(member.contacts)
      ? member.contacts.filter(contact => typeof contact === 'string' && contact.trim())
      : [];
    const getHandle = (link, platform) => {
      try {
        const url = new URL(link);
        const hostname = url.hostname.replace(/^www\./, '');
        const path = url.pathname.split('/').filter(Boolean);

        if (platform === 'telegram' && (hostname === 't.me' || hostname === 'telegram.me')) {
          const handle = path[0] === 's' ? path[1] : path[0];
          return handle && !handle.startsWith('+') && handle !== 'joinchat' ? handle : '';
        }

        if (platform === 'youtube' && (hostname === 'youtube.com' || hostname === 'm.youtube.com')) {
          if (['watch', 'shorts', 'playlist', 'live', 'embed'].includes(path[0])) {
            return '';
          }
          const handle = path[0] === 'channel' || path[0] === 'c' || path[0] === 'user'
            ? path[1]
            : path[0];
          return handle ? handle.replace(/^@/, '') : '';
        }
      } catch {
        return '';
      }

      return '';
    };
    const telegramLink = contacts.find(link => getHandle(link, 'telegram'));
    const youtubeLink = contacts.find(link => getHandle(link, 'youtube'));
    const fallbacks = [];

    if (telegramLink) {
      const telegramHandle = encodeURIComponent(getHandle(telegramLink, 'telegram'));
      fallbacks.push(`https://t.me/i/userpic/320/${telegramHandle}.jpg`);
    }
    if (youtubeLink) {
      if (typeof member.youtubeAvatar === 'string' && member.youtubeAvatar.startsWith('https://')) {
        fallbacks.push(member.youtubeAvatar);
      }
      fallbacks.push(`https://unavatar.io/youtube/${encodeURIComponent(getHandle(youtubeLink, 'youtube'))}`);
    }

    return fallbacks;
  }
});
