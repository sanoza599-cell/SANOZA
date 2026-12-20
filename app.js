const STORAGE_KEY = "sanoza-family-v1";
const whatsappUrl = "https://wa.me/27745751139";
const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
const seedPosts = [
  {
    id: "welcome-1",
    author: "Nia Williams",
    avatar: "N",
    color: "avatar-pink",
    time: "2 hours ago",
    text: "A little reminder for today: you don't have to have it all figured out to be exactly where you need to be. Sending a little sunshine to everyone in SANOZA Family ☀️",
    image: "./assets/morning.svg",
    likes: 24,
    likedBy: [],
    comments: [
      { author: "Lebo M.", text: "Needed this today 💙", avatar: "L" },
      { author: "Amara K.", text: "Sending sunshine right back!", avatar: "A" }
    ]
  },
  {
    id: "welcome-2",
    author: "Lebo Mokoena",
    avatar: "L",
    color: "avatar-mint",
    time: "5 hours ago",
    text: "The best plans are sometimes the simple ones: good coffee, a slow morning, and people who make you feel at home. What little thing made you smile this week? 💙",
    image: "",
    likes: 18,
    likedBy: [],
    comments: [{ author: "Nia W.", text: "A voice note from my sister. Always 🥰", avatar: "N" }]
  },
  {
    id: "welcome-3",
    author: "Amara Khan",
    avatar: "A",
    color: "avatar-gold",
    time: "Yesterday",
    text: "Made something new this weekend and I'm feeling brave enough to share it. A little reminder that trying is its own kind of win ✨",
    image: "./assets/blooms.svg",
    likes: 32,
    likedBy: [],
    comments: []
  }
];

function freshState() {
  return { users: [], currentUser: null, posts: structuredClone(seedPosts) };
}

function loadState() {
  const saved = localStorage.getItem(STORAGE_KEY);
  if (!saved) return freshState();
  const parsed = JSON.parse(saved);
  if (!parsed || !Array.isArray(parsed.users) || !Array.isArray(parsed.posts)) {
    throw new Error("Saved SANOZA data is not valid. Clear this site's saved data to start fresh.");
  }
  return parsed;
}

let state;
try {
  state = loadState();
} catch (error) {
  state = freshState();
  showToast(error.message);
}

let activeFilter = "recent";
let searchTerm = "";
let toastTimer;
let pendingPhoto = "";

function persist() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    return true;
  } catch (error) {
    showToast(error.name === "QuotaExceededError"
      ? "Your browser storage is full. Remove a large photo and try again."
      : "Could not save your changes in this browser.");
    return false;
  }
}

function escapeHTML(value = "") {
  return String(value).replace(/[&<>"']/g, (char) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[char]);
}

function currentUser() {
  return state.users.find((user) => user.id === state.currentUser) || null;
}

function initials(name = "S") {
  return name.trim().split(/\s+/).slice(0, 2).map((part) => part[0] || "").join("").toUpperCase();
}

function avatarMarkup(user, extraClass = "") {
  if (user?.photo) return `<div class="avatar ${extraClass}"><img src="${escapeHTML(user.photo)}" alt=""></div>`;
  const color = user?.color || "avatar-blue";
  return `<div class="avatar ${escapeHTML(color)} ${extraClass}">${escapeHTML(user?.avatar || initials(user?.name || "S"))}</div>`;
}

function showToast(message) {
  const toast = $("#toast");
  if (!toast) return;
  toast.textContent = message;
  toast.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove("show"), 2800);
}

function renderChrome() {
  const user = currentUser();
  const authButton = $("#auth-top-button");
  const topAvatar = $("#top-avatar");
  if (user) {
    authButton.classList.add("hidden");
    topAvatar.classList.remove("hidden");
    topAvatar.innerHTML = user.photo ? `<img src="${escapeHTML(user.photo)}" alt="">` : escapeHTML(user.avatar || initials(user.name));
    topAvatar.className = `avatar-button ${user.color || "avatar-blue"}`;
    $("#profile-mini").innerHTML = `${avatarMarkup(user, "avatar-large")}<div class="profile-mini-copy"><strong>${escapeHTML(user.name)}</strong><span>${escapeHTML(user.bio || "A SANOZA Family member")}</span></div>`;
    $("#composer-avatar").innerHTML = user.photo ? `<img src="${escapeHTML(user.photo)}" alt="">` : escapeHTML(user.avatar || initials(user.name));
    $("#composer-avatar").className = `avatar ${user.color || "avatar-blue"}`;
    $("#composer-prompt").textContent = `Share a moment, ${user.name.split(" ")[0]}...`;
  } else {
    authButton.classList.remove("hidden");
    topAvatar.classList.add("hidden");
    $("#profile-mini").innerHTML = '<div class="avatar avatar-large avatar-blue">S</div><div class="profile-mini-copy"><strong>Welcome to SANOZA</strong><span>Find your people.</span></div>';
    $("#composer-avatar").textContent = "S";
    $("#composer-avatar").className = "avatar avatar-blue";
    $("#composer-prompt").textContent = "Share a moment with your family...";
  }
}

function visiblePosts() {
  const posts = [...state.posts];
  if (searchTerm) {
    const query = searchTerm.toLocaleLowerCase();
    return posts.filter((post) => `${post.author} ${post.text} ${(post.comments || []).map((comment) => `${comment.author} ${comment.text}`).join(" ")}`.toLocaleLowerCase().includes(query));
  }
  if (activeFilter === "popular") return posts.sort((a, b) => (b.likes || 0) - (a.likes || 0));
  return posts;
}

function renderFeed() {
  const feed = $("#feed");
  const posts = visiblePosts();
  feed.innerHTML = posts.map((post) => {
    const liked = currentUser() && (post.likedBy || []).includes(currentUser().id);
    const comments = (post.comments || []).map((comment) => `
      <div class="comment"><div class="comment-avatar">${escapeHTML(comment.avatar || initials(comment.author))}</div>
        <div class="comment-body"><strong>${escapeHTML(comment.author)}</strong>${escapeHTML(comment.text)}</div></div>`).join("");
    const ownPost = currentUser() && post.userId === currentUser().id;
    return `<article class="post card" data-post-id="${escapeHTML(post.id)}">
      <div class="post-head">${avatarMarkup({ avatar: post.avatar, color: post.color, photo: post.authorPhoto })}
        <div class="post-author"><strong>${escapeHTML(post.author)}</strong><span class="post-meta">${escapeHTML(post.time || "Just now")} · SANOZA Family</span></div>
        ${ownPost ? '<button class="post-menu" type="button" data-action="delete" aria-label="Delete your post">···</button>' : ""}
      </div>
      ${post.text ? `<p class="post-copy">${escapeHTML(post.text)}</p>` : ""}
      ${post.image ? `<img class="post-image" src="${escapeHTML(post.image)}" alt="Photo shared with SANOZA Family" loading="lazy">` : ""}
      <div class="post-stats"><span class="likes-label"><span class="like-bubbles">♥</span>${Number(post.likes || 0)} ${post.likes === 1 ? "like" : "likes"}</span><span>${(post.comments || []).length} comments</span></div>
      <div class="post-actions">
        <button class="post-action ${liked ? "liked" : ""}" type="button" data-action="like"><span class="action-icon">${liked ? "♥" : "♡"}</span>${liked ? "Liked" : "Like"}</button>
        <button class="post-action" type="button" data-action="comment"><span class="action-icon">○</span>Comment</button>
        <button class="post-action" type="button" data-action="share"><span class="action-icon">↗</span>Share</button>
      </div>
      ${comments ? `<div class="post-comments">${comments}</div>` : ""}
      <form class="comment-form"><div class="comment-avatar">${escapeHTML(currentUser()?.avatar || "S")}</div>
        <input name="comment" maxlength="400" placeholder="${currentUser() ? "Write a kind comment..." : "Join SANOZA Family to comment"}" aria-label="Write a comment" ${currentUser() ? "" : "disabled"}>
        <button type="submit" ${currentUser() ? "" : "disabled"}>Send</button></form>
    </article>`;
  }).join("");
  $("#empty-feed").classList.toggle("hidden", posts.length > 0);
}

function render() {
  renderChrome();
  renderFeed();
}

function openAuth(mode = "register") {
  const registering = mode === "register";
  $("#modal-root").innerHTML = `<div class="modal-backdrop" data-dismiss="true"><section class="modal" role="dialog" aria-modal="true" aria-labelledby="modal-title">
    <div class="modal-header"><div><span class="eyebrow">SANOZA FAMILY</span><h2 id="modal-title">${registering ? "Come on in." : "Welcome back."}</h2></div><button class="modal-close" type="button" aria-label="Close dialog">×</button></div>
    <div class="modal-body"><p class="modal-intro">${registering ? "Make a little space for the people and moments you love." : "Your people are right where you left them."}</p>
      <form id="auth-form">
        ${registering ? `<div class="form-field"><label for="auth-name">Your name</label><input id="auth-name" name="name" autocomplete="name" maxlength="60" required placeholder="e.g. Nia Williams"></div>` : ""}
        <div class="form-field"><label for="auth-contact">Email or phone number</label><input id="auth-contact" name="contact" autocomplete="username" required placeholder="you@example.com or +27..."></div>
        ${registering ? '<div class="form-field"><label for="auth-password">Create a password</label><input id="auth-password" name="password" type="password" autocomplete="new-password" minlength="8" required placeholder="At least 8 characters"></div>' : '<div class="form-field"><label for="auth-password">Password</label><input id="auth-password" name="password" type="password" autocomplete="current-password" required placeholder="Your password"></div>'}
        <p class="form-error" id="form-error" role="alert"></p>
        <button class="button button-primary button-full" type="submit">${registering ? "Create your account" : "Log in"} <span>→</span></button>
      </form>
      <p class="form-switch">${registering ? "Already one of us?" : "New to SANOZA?"} <button type="button" id="auth-switch">${registering ? "Log in" : "Join the family"}</button></p>
      <p class="local-notice">Preview note: accounts and activity are stored only in this browser. Don't use a password you use elsewhere.</p>
    </div></section></div>`;
  $("#auth-name")?.focus();
  $("#auth-contact")?.focus();
}

function openProfile() {
  const user = currentUser();
  if (!user) return openAuth("register");
  $("#modal-root").innerHTML = `<div class="modal-backdrop" data-dismiss="true"><section class="modal" role="dialog" aria-modal="true" aria-labelledby="modal-title">
    <div class="modal-header"><div><span class="eyebrow">YOUR SPACE</span><h2 id="modal-title">Your profile</h2></div><button class="modal-close" type="button" aria-label="Close dialog">×</button></div>
    <div class="modal-body"><form id="profile-form">
      <div class="form-field"><label for="profile-name">Display name</label><input id="profile-name" name="name" maxlength="60" value="${escapeHTML(user.name)}" required></div>
      <div class="form-field"><label for="profile-bio">A little about you</label><textarea id="profile-bio" name="bio" maxlength="180" placeholder="What makes you, you?">${escapeHTML(user.bio || "")}</textarea></div>
      <p class="form-error" id="form-error" role="alert"></p>
      <button class="button button-primary button-full" type="submit">Save profile</button>
    </form><button id="logout-button" class="button button-outline button-full" type="button" style="margin-top:10px">Log out</button>
      <p class="local-notice">Your profile is saved in this browser only.</p>
    </div></section></div>`;
}

function openComposer(photo = "") {
  if (!currentUser()) return openAuth("register");
  pendingPhoto = photo;
  $("#modal-root").innerHTML = `<div class="modal-backdrop" data-dismiss="true"><section class="modal" role="dialog" aria-modal="true" aria-labelledby="modal-title">
    <div class="modal-header"><div><span class="eyebrow">SHARE A MOMENT</span><h2 id="modal-title">A little update.</h2></div><button class="modal-close" type="button" aria-label="Close dialog">×</button></div>
    <div class="modal-body"><form id="post-form">
      ${pendingPhoto ? `<img class="modal-image-preview" src="${escapeHTML(pendingPhoto)}" alt="Selected photo preview">` : ""}
      <div class="form-field"><label for="post-text">What would you like to share?</label><textarea id="post-text" name="text" maxlength="1200" placeholder="Say something kind..."></textarea></div>
      <p class="form-error" id="form-error" role="alert"></p>
      <button class="button button-primary button-full" type="submit">Share with SANOZA Family <span>↗</span></button>
    </form><p class="local-notice">Your post is saved in this browser preview and won't be visible to other visitors.</p></div></section></div>`;
  $("#post-text").focus();
}

function closeModal() {
  $("#modal-root").innerHTML = "";
  pendingPhoto = "";
}

function normalizeContact(value) {
  const trimmed = value.trim().toLocaleLowerCase();
  return trimmed.includes("@") ? trimmed : trimmed.replace(/[\s().-]/g, "");
}

function validContact(value) {
  if (value.includes("@")) return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
  return /^\+?[0-9][0-9\s().-]{5,18}$/.test(value);
}

function randomHex(bytes) {
  return [...crypto.getRandomValues(new Uint8Array(bytes))].map((byte) => byte.toString(16).padStart(2, "0")).join("");
}

async function passwordHash(password, salt) {
  const material = await crypto.subtle.importKey("raw", new TextEncoder().encode(password), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits({ name: "PBKDF2", salt: Uint8Array.from(salt.match(/.{2}/g), (part) => parseInt(part, 16)), iterations: 180000, hash: "SHA-256" }, material, 256);
  return [...new Uint8Array(bits)].map((byte) => byte.toString(16).padStart(2, "0")).join("");
}

function timeLabel() {
  return "Just now";
}

async function resizeImage(file) {
  if (!file.type.startsWith("image/")) throw new Error("Choose an image file to share.");
  if (file.size > 12 * 1024 * 1024) throw new Error("Choose an image smaller than 12 MB.");
  const url = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.src = url;
    await image.decode();
    const scale = Math.min(1, 1500 / Math.max(image.naturalWidth, image.naturalHeight));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(image.naturalWidth * scale);
    canvas.height = Math.round(image.naturalHeight * scale);
    canvas.getContext("2d").drawImage(image, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL("image/jpeg", 0.78);
  } finally {
    URL.revokeObjectURL(url);
  }
}

document.addEventListener("click", async (event) => {
  const target = event.target;
  if (target.closest("#auth-top-button")) return currentUser() ? openProfile() : openAuth("login");
  if (target.closest("#banner-join, #side-join, #composer-join")) return currentUser() ? openComposer() : openAuth("register");
  if (target.closest("#top-avatar, [data-nav='profile']")) return openProfile();
  if (target.closest("#composer-prompt, #text-action, #mobile-create")) return openComposer();
  if (target.closest("#photo-action")) {
    if (!currentUser()) return openAuth("register");
    return $("#photo-input").click();
  }
  if (target.closest("#auth-switch")) return openAuth($("#auth-switch").textContent === "Log in" ? "login" : "register");
  if (target.closest(".modal-close") || (target.matches(".modal-backdrop") && target.dataset.dismiss)) return closeModal();
  if (target.closest("#logout-button")) {
    state.currentUser = null;
    persist();
    closeModal();
    render();
    return showToast("You’ve logged out. See you soon!");
  }
  const nav = target.closest("[data-nav]");
  if (nav) {
    $$(".nav-item, .mobile-nav-item").forEach((item) => item.classList.toggle("active", item.dataset.nav === nav.dataset.nav));
    if (nav.dataset.nav === "feed") window.scrollTo({ top: 0, behavior: "smooth" });
    return;
  }
  const filter = target.closest("[data-filter]");
  if (filter) {
    activeFilter = filter.dataset.filter;
    $$(".filter-button").forEach((button) => button.classList.toggle("active", button === filter));
    return renderFeed();
  }
  const action = target.closest("[data-action]");
  if (action) {
    const article = action.closest("[data-post-id]");
    const post = state.posts.find((item) => item.id === article.dataset.postId);
    if (!post) return;
    if (action.dataset.action === "like") {
      if (!currentUser()) return openAuth("register");
      post.likedBy ||= [];
      const index = post.likedBy.indexOf(currentUser().id);
      if (index >= 0) {
        post.likedBy.splice(index, 1);
        post.likes = Math.max(0, post.likes - 1);
      } else {
        post.likedBy.push(currentUser().id);
        post.likes = (post.likes || 0) + 1;
      }
      persist();
      return renderFeed();
    }
    if (action.dataset.action === "comment") {
      const input = $(".comment-form input", article);
      input.focus();
      return;
    }
    if (action.dataset.action === "share") {
      const shareUrl = `${location.origin}${location.pathname}#${post.id}`;
      if (navigator.share) {
        try { await navigator.share({ title: "SANOZA Family", text: post.text, url: shareUrl }); }
        catch (error) { if (error.name !== "AbortError") showToast("Could not share this moment."); }
      } else if (navigator.clipboard) {
        try { await navigator.clipboard.writeText(shareUrl); showToast("Post link copied."); }
        catch { showToast("Could not copy the post link."); }
      } else showToast("Sharing isn't available in this browser.");
      return;
    }
    if (action.dataset.action === "delete" && window.confirm("Delete this post from this browser?")) {
      state.posts = state.posts.filter((item) => item.id !== post.id);
      persist();
      renderFeed();
      showToast("Your post was removed.");
    }
  }
});

document.addEventListener("submit", async (event) => {
  event.preventDefault();
  const form = event.target;
  const errorNode = $("#form-error", form);
  if (form.id === "auth-form") {
    const values = new FormData(form);
    const contact = normalizeContact(values.get("contact"));
    const password = String(values.get("password") || "");
    try {
      if (!validContact(String(values.get("contact") || ""))) throw new Error("Enter a valid email address or phone number.");
      if (form.querySelector('[name="name"]')) {
        const name = String(values.get("name") || "").trim();
        if (name.length < 2) throw new Error("Please enter your name.");
        if (password.length < 8) throw new Error("Use at least 8 characters for your password.");
        if (state.users.some((user) => user.contact === contact)) throw new Error("An account with that email or phone already exists. Try logging in.");
        const salt = randomHex(16);
        const hash = await passwordHash(password, salt);
        const user = { id: crypto.randomUUID(), name, contact, salt, hash, bio: "", color: "avatar-blue", avatar: initials(name) };
        state.users.push(user);
        state.currentUser = user.id;
      } else {
        const user = state.users.find((item) => item.contact === contact);
        if (!user || (await passwordHash(password, user.salt)) !== user.hash) throw new Error("That email/phone and password combination wasn't found in this browser.");
        state.currentUser = user.id;
      }
      if (!persist()) return;
      closeModal();
      render();
      showToast(`Welcome${currentUser() ? `, ${currentUser().name.split(" ")[0]}` : ""}!`);
    } catch (error) {
      errorNode.textContent = error.message || "Could not complete account setup.";
    }
    return;
  }
  if (form.id === "profile-form") {
    const values = new FormData(form);
    const name = String(values.get("name") || "").trim();
    if (name.length < 2) {
      errorNode.textContent = "Please enter a name with at least 2 characters.";
      return;
    }
    const user = currentUser();
    user.name = name;
    user.avatar = initials(name);
    user.bio = String(values.get("bio") || "").trim();
    if (!persist()) return;
    closeModal();
    render();
    showToast("Your profile is up to date.");
    return;
  }
  if (form.id === "post-form") {
    const text = String(new FormData(form).get("text") || "").trim();
    if (!text && !pendingPhoto) {
      errorNode.textContent = "Add a note or choose a photo before sharing.";
      return;
    }
    const user = currentUser();
    state.posts.unshift({
      id: crypto.randomUUID(), userId: user.id, author: user.name, avatar: user.avatar, color: user.color,
      authorPhoto: user.photo || "", time: timeLabel(), text, image: pendingPhoto, likes: 0, likedBy: [], comments: []
    });
    if (!persist()) {
      state.posts.shift();
      return;
    }
    closeModal();
    renderFeed();
    showToast("Your moment is in the feed!");
    return;
  }
  if (form.matches(".comment-form")) {
    if (!currentUser()) return openAuth("register");
    const text = String(new FormData(form).get("comment") || "").trim();
    if (!text) return;
    const article = form.closest("[data-post-id]");
    const post = state.posts.find((item) => item.id === article.dataset.postId);
    post.comments ||= [];
    post.comments.push({ author: currentUser().name, text, avatar: currentUser().avatar });
    if (!persist()) {
      post.comments.pop();
      return;
    }
    renderFeed();
  }
});

$("#photo-input").addEventListener("change", async (event) => {
  const file = event.target.files?.[0];
  event.target.value = "";
  if (!file) return;
  try {
    const photo = await resizeImage(file);
    openComposer(photo);
  } catch (error) {
    showToast(error.message || "Could not open that photo.");
  }
});

$("#search-input").addEventListener("input", (event) => {
  searchTerm = event.target.value.trim();
  renderFeed();
});

$$(".filter-button").forEach((button) => button.addEventListener("click", () => {
  activeFilter = button.dataset.filter;
  $$(".filter-button").forEach((item) => item.classList.toggle("active", item === button));
  renderFeed();
}));

document.addEventListener("keydown", (event) => {
  if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
    event.preventDefault();
    $("#search-input").focus();
  }
  if (event.key === "Escape") closeModal();
});

render();
