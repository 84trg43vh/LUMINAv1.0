// Efeito de digitação no título
document.addEventListener('DOMContentLoaded', function() {
    // Efeito de digitação
    const titleElement = document.querySelector('.hero-content h1');
    const originalText = titleElement.textContent;
    titleElement.textContent = '';
    
    let i = 0;
    const typeWriter = () => {
        if (i < originalText.length) {
            titleElement.textContent += originalText.charAt(i);
            i++;
            setTimeout(typeWriter, 50);
        }
    };
    
    // Inicia o efeito de digitação
    setTimeout(typeWriter, 500);
    
    // Efeito de parallax suave
    document.addEventListener('mousemove', parallax);
    function parallax(e) {
        document.querySelectorAll('.chat-window, .feature').forEach(layer => {
            const speed = layer.getAttribute('data-speed');
            if (speed) {
                const x = (window.innerWidth - e.pageX * speed) / 100;
                const y = (window.innerHeight - e.pageY * speed) / 100;
                layer.style.transform = `translateX(${x}px) translateY(${y}px)`;
            }
        });
    }
    
    // Animação de aparição dos elementos ao rolar
    const observerOptions = {
        root: null,
        rootMargin: '0px',
        threshold: 0.1
    };
    
    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add('animate__animated', 'animate__fadeInUp');
            }
        });
    }, observerOptions);
    
    // Observar elementos para animação
    document.querySelectorAll('.feature, .platform').forEach(el => {
        observer.observe(el);
    });
    
    // Efeito de brilho interativo no diamante
    const diamond = document.querySelector('.diamond');
    document.addEventListener('mousemove', (e) => {
        const x = e.clientX / window.innerWidth;
        const y = e.clientY / window.innerHeight;
        
        diamond.style.boxShadow = `
            ${x * 20 - 10}px ${y * 20 - 10}px 30px rgba(161, 0, 255, 0.7),
            ${-x * 20 + 10}px ${-y * 20 + 10}px 30px rgba(0, 195, 255, 0.7)
        `;
    });
    
    // Simular mensagens de chat
    const chatMessages = document.querySelector('.chat-messages');
    const messages = [
        { text: "Adorei o design do LUMINA!", type: "received" },
        { text: "É incrível, né? A qualidade das chamadas é impressionante!", type: "sent" },
        { text: "Sim, e os emojis são tão expressivos!", type: "received" }
    ];
    
    let messageIndex = 0;
    const addMessage = () => {
        if (messageIndex < messages.length) {
            const message = messages[messageIndex];
            const messageEl = document.createElement('div');
            messageEl.classList.add('message', message.type);
            
            const p = document.createElement('p');
            p.textContent = message.text;
            
            const time = document.createElement('span');
            time.classList.add('time');
            time.textContent = '12:0' + (messageIndex + 1);
            
            messageEl.appendChild(p);
            messageEl.appendChild(time);
            
            chatMessages.appendChild(messageEl);
            chatMessages.scrollTop = chatMessages.scrollHeight;
            
            messageIndex++;
            setTimeout(addMessage, 1500);
        }
    };
    
    // Inicia a simulação de chat após um delay
    setTimeout(addMessage, 2000);
});