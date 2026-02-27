let cart = JSON.parse(localStorage.getItem("cart")) || [];
let currentFilter = "all";

function loadProducts(category = "all") {
    const products = JSON.parse(localStorage.getItem("products")) || getDefaultProducts();
    const container = document.getElementById("product-list");
    container.innerHTML = "";

    let filtered = category === "all"
        ? products
        : products.filter(p => p.category === category);

    if (filtered.length === 0) {
        container.innerHTML = '<p style="text-align: center; padding: 40px; grid-column: 1/-1; color: #666;">No products found in this category</p>';
        return;
    }

    filtered.forEach((product, index) => {
        container.innerHTML += `
            <div class="product-card">
                <img src="${product.image}" alt="${product.name}" onerror="this.src='https://via.placeholder.com/240x220?text=Product+Image'">
                <div class="product-info">
                    <h3>${product.name}</h3>
                    <div class="product-price">UGX ${Number(product.price).toLocaleString()}</div>
                    <button onclick="addToCart('${product.name.replace(/'/g, "\\'")}' , ${product.price})">Add to Cart</button>
                </div>
            </div>
        `;
    });
}

function getDefaultProducts() {
    return [
        { name: "Johnnie Walker Red Label", price: 85000, category: "Whiskey", image: "https://via.placeholder.com/240x220?text=Whiskey" },
        { name: "Hennessy VSOP", price: 250000, category: "Whiskey", image: "https://via.placeholder.com/240x220?text=Hennessy" },
        { name: "Chateau Margaux", price: 180000, category: "Wine", image: "https://via.placeholder.com/240x220?text=Wine" },
        { name: "Moscato d'Asti", price: 45000, category: "Wine", image: "https://via.placeholder.com/240x220?text=Moscato" },
        { name: "Corona Extra", price: 12000, category: "Beer", image: "https://via.placeholder.com/240x220?text=Corona" },
        { name: "Guinness Draught", price: 10000, category: "Beer", image: "https://via.placeholder.com/240x220?text=Guinness" }
    ];
}

function addToCart(productName, price) {
    // Check if product already exists in cart
    const existingItem = cart.find(item => item.name === productName);
    
    if (existingItem) {
        existingItem.quantity++;
    } else {
        cart.push({
            name: productName,
            price: price,
            quantity: 1
        });
    }
    
    // Save to localStorage
    localStorage.setItem("cart", JSON.stringify(cart));
    updateCartCount();
    showNotification(`Added ${productName} to cart!`);
}

function updateCartCount() {
    const count = cart.reduce((total, item) => total + item.quantity, 0);
    document.getElementById("cart-count").innerText = count;
}

function openCart() {
    displayCartItems();
    document.getElementById("cartModal").style.display = "flex";
}

function closeCart() {
    document.getElementById("cartModal").style.display = "none";
}

function displayCartItems() {
    const cartItemsContainer = document.getElementById("cartItems");
    
    if (cart.length === 0) {
        cartItemsContainer.innerHTML = '<div class="empty-cart"><p>Your cart is empty</p></div>';
        document.querySelector(".cart-summary").style.display = "none";
        return;
    }
    
    document.querySelector(".cart-summary").style.display = "block";
    
    let html = '<div class="cart-items-list">';
    let total = 0;
    
    cart.forEach((item, index) => {
        const itemTotal = item.price * item.quantity;
        total += itemTotal;
        
        html += `
            <div class="cart-item">
                <div class="cart-item-info">
                    <h4>${item.name}</h4>
                    <p class="cart-item-price">UGX ${Number(item.price).toLocaleString()}</p>
                </div>
                <div class="cart-item-quantity">
                    <button onclick="decreaseQuantity(${index})">−</button>
                    <span>${item.quantity}</span>
                    <button onclick="increaseQuantity(${index})">+</button>
                </div>
                <div class="cart-item-total">
                    <p>UGX ${Number(itemTotal).toLocaleString()}</p>
                    <button class="remove-btn" onclick="removeFromCart(${index})">&times;</button>
                </div>
            </div>
        `;
    });
    
    html += '</div>';
    cartItemsContainer.innerHTML = html;
    document.getElementById("cartTotal").innerText = `UGX ${Number(total).toLocaleString()}`;
}

function increaseQuantity(index) {
    cart[index].quantity++;
    localStorage.setItem("cart", JSON.stringify(cart));
    updateCartCount();
    displayCartItems();
}

function decreaseQuantity(index) {
    if (cart[index].quantity > 1) {
        cart[index].quantity--;
    } else {
        removeFromCart(index);
        return;
    }
    localStorage.setItem("cart", JSON.stringify(cart));
    updateCartCount();
    displayCartItems();
}

function removeFromCart(index) {
    const itemName = cart[index].name;
    cart.splice(index, 1);
    localStorage.setItem("cart", JSON.stringify(cart));
    updateCartCount();
    displayCartItems();
    showNotification(`${itemName} removed from cart`);
}

function checkout() {
    if (cart.length === 0) {
        alert("Your cart is empty!");
        return;
    }
    
    const total = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
    const message = `I want to order the following items:\n\n${cart.map(item => `- ${item.name} x${item.quantity} = UGX ${Number(item.price * item.quantity).toLocaleString()}`).join("\n")}\n\nTotal: UGX ${Number(total).toLocaleString()}`;
    
    const whatsappLink = `https://wa.me/256774472991?text=${encodeURIComponent(message)}`;
    window.open(whatsappLink, '_blank');
    
    // Clear the cart after checkout
    cart = [];
    localStorage.setItem("cart", JSON.stringify(cart));
    updateCartCount();
    closeCart();
    displayCartItems();
    showNotification("✅ Order placed! Cart cleared.");
}

function showNotification(message) {
    const notification = document.createElement('div');
    notification.className = 'notification';
    notification.textContent = message;
    document.body.appendChild(notification);
    
    setTimeout(() => {
        notification.classList.add('show');
    }, 10);
    
    setTimeout(() => {
        notification.classList.remove('show');
        setTimeout(() => notification.remove(), 300);
    }, 2000);
}

function filterProducts(category) {
    currentFilter = category;
    loadProducts(category);
}

// AGE VERIFICATION
function ageVerificationSuccess() {
    localStorage.setItem("ageVerified", "true");
    localStorage.setItem("ageVerificationDate", new Date().getTime());
    document.getElementById("ageVerificationModal").style.display = "none";
    // Load all content after verification
    loadProducts();
    updateCartCount();
}

function ageVerificationFailed() {
    alert("You must be 18 or older to access this website.");
    window.location.href = "https://www.google.com";
}

function checkAgeVerification() {
    const ageVerified = localStorage.getItem("ageVerified");
    const verificationDate = localStorage.getItem("ageVerificationDate");
    const oneYearInMs = 365 * 24 * 60 * 60 * 1000;
    
    if (!ageVerified || !verificationDate || (new Date().getTime() - verificationDate) > oneYearInMs) {
        // Show modal - user not verified
        document.getElementById("ageVerificationModal").style.display = "flex";
    } else {
        // Hide modal if already verified and load content
        document.getElementById("ageVerificationModal").style.display = "none";
        loadProducts();
        updateCartCount();
    }
}

// LIVE CHAT SUPPORT
function toggleChat() {
    const chatMessages = document.getElementById("chatMessages");
    const chatInputArea = document.getElementById("chatInputArea");
    const isVisible = chatMessages.style.display !== "none";
    
    chatMessages.style.display = isVisible ? "none" : "block";
    chatInputArea.style.display = isVisible ? "none" : "flex";
}

function sendChatMessage() {
    const chatInput = document.getElementById("chatInput");
    const message = chatInput.value.trim();
    
    if (!message) return;
    
    const chatMessages = document.getElementById("chatMessages");
    
    // Add user message
    const userMessageDiv = document.createElement("div");
    userMessageDiv.className = "chat-message user-message";
    userMessageDiv.innerHTML = `
        <p>${escapeHtml(message)}</p>
        <p class="chat-time">Just now</p>
    `;
    chatMessages.appendChild(userMessageDiv);
    
    chatInput.value = "";
    chatMessages.scrollTop = chatMessages.scrollHeight;
    
    // Simulate bot response after 1 second
    setTimeout(() => {
        const botResponse = generateBotResponse(message);
        const botMessageDiv = document.createElement("div");
        botMessageDiv.className = "chat-message bot-message";
        botMessageDiv.innerHTML = `
            <p>${botResponse}</p>
            <p class="chat-time">Just now</p>
        `;
        chatMessages.appendChild(botMessageDiv);
        chatMessages.scrollTop = chatMessages.scrollHeight;
    }, 1000);
}

function sendQuickReply(message) {
    document.getElementById("chatInput").value = message;
    const chatMessages = document.getElementById("chatMessages");
    
    // Add user message
    const userMessageDiv = document.createElement("div");
    userMessageDiv.className = "chat-message user-message";
    userMessageDiv.innerHTML = `
        <p>${message}</p>
        <p class="chat-time">Just now</p>
    `;
    chatMessages.appendChild(userMessageDiv);
    
    // Simulate bot response
    setTimeout(() => {
        const botResponse = generateBotResponse(message);
        const botMessageDiv = document.createElement("div");
        botMessageDiv.className = "chat-message bot-message";
        botMessageDiv.innerHTML = `
            <p>${botResponse}</p>
            <p class="chat-time">Just now</p>
        `;
        chatMessages.appendChild(botMessageDiv);
        chatMessages.scrollTop = chatMessages.scrollHeight;
    }, 1000);
}

function handleChatKeypress(event) {
    if (event.key === "Enter") {
        sendChatMessage();
    }
}

function generateBotResponse(userMessage) {
    const message = userMessage.toLowerCase();
    
    if (message.includes("hour") || message.includes("time")) {
        return "📅 Our business hours are: Mon-Fri: 8:00 AM - 6:00 PM, Sat-Sun: 9:00 AM - 5:00 PM. We're available 24/7 via WhatsApp!";
    } else if (message.includes("deliver") || message.includes("delivery")) {
        return "🚚 Yes! We offer fast delivery across Kampala. Delivery times vary by location. Write us a message or call +256 789 651 457 for details!";
    } else if (message.includes("support") || message.includes("help")) {
        return "👋 We're here to help! Is there anything specific I can assist you with? You can also reach our team at info@benjiliquors.com or call us at +256 789 651 457.";
    } else if (message.includes("product") || message.includes("item")) {
        return "🛍️ We have a wide selection of premium wines, whiskeys, beers, and spirits. Check out our shop to browse all available products!";
    } else if (message.includes("price") || message.includes("cost")) {
        return "💰 Our prices range from budget-friendly options to premium selections. Browse our shop to find products in your price range!";
    } else if (message.includes("payment") || message.includes("pay")) {
        return "💳 We accept payments via WhatsApp, bank transfer, and cash on delivery. Just complete your order and our team will guide you through payment!";
    } else {
        return "👋 Thanks for reaching out! Our team will get back to you shortly. You can also contact us at +256 789 651 457 or info@benjiliquors.com. Have a great day!";
    }
}

function escapeHtml(text) {
    const map = {
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#039;'
    };
    return text.replace(/[&<>"']/g, m => map[m]);
}


function toggleNav() {
    const navbar = document.querySelector('.navbar');
    if (!navbar) return;
    navbar.classList.toggle('nav-open');
}

window.onload = () => {
    checkAgeVerification();
};