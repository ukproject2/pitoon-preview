const siteEditor = (() => {
  const theme = {
    gold: ["Accent / gold", "#ffbf36"],
    ink: ["Heading and text", "#102528"],
    deep: ["Dark surfaces", "#0a1b20"],
    paper: ["Page background", "#fbf9f4"],
    muted: ["Secondary text", "#516364"]
  };
  const motion = {
    cursor: "Cursor trail",
    counters: "Animated statistics",
    reviews: "Testimonials autoplay",
    serviceClips: "Service background videos",
    metricClips: "Statistics background videos",
    processClips: "Process clips",
    sticky: "Sticky navigation",
    cards: "Service card hover effects",
    metrics: "Statistics icon hover effects",
    process: "Work process hover effects",
    team: "Team photo hover effects"
  };
  const areas = [
    ["general", "Site title and SEO", "head"],
    ["header", "Header and navigation", ".header"],
    ["home", "Hero", ".hero-inner"],
    ["services", "Service cards", "#services"],
    ["stats", "Statistics", ".metrics"],
    ["about", "Testimonials", "#about"],
    ["process", "Work process", "#process"],
    ["team", "Team profiles", "#team"],
    ["quote", "Quote form", "#quote"],
    ["contact", "Footer and newsletter", "#contact"]
  ];
  const movable = ["services", "stats", "about", "process", "team", "portfolio", "quote"];
  function sectionOrder(saved = []) {
    const sections = [...new Set([...saved, ...movable])].filter(id => movable.includes(id));
    if (!saved.includes("portfolio")) {
      sections.splice(sections.indexOf("portfolio"), 1);
      sections.splice(sections.indexOf("quote"), 0, "portfolio");
    }
    return sections;
  }
  const mediaSections = {
    home: 57, services: 72, stats: 64, about: 100, process: 90, team: 100, quote: 62
  };
  const socialPlatforms = {
    linkedin: ["LinkedIn", "in"], tiktok: ["TikTok", "♪"], youtube: ["YouTube", "▶"],
    facebook: ["Facebook", "f"], instagram: ["Instagram", "◎"], x: ["X", "𝕏"],
    pinterest: ["Pinterest", "p"], threads: ["Threads", "@"], github: ["GitHub", "GH"],
    behance: ["Behance", "Bē"], telegram: ["Telegram", "➤"]
  };
  const serviceActions = {
    "digital-marketing": "Grow your digital reach", "app-development": "Build mobile and web apps",
    "website-design": "Design websites", chatbots: "Automate customer conversations",
    "forex-trading-bots": "Build rule-based Forex bots", "software-development": "Develop custom software"
  };
  const contactDefaults = {
    address: "66 Road Brooklyn Street, 600, New York, USA",
    email: "needhelp@company.com"
  };

  function applySharedContact(doc, settings) {
    const address = settings.fields?.["public.address"]?.trim() || contactDefaults.address;
    const savedEmail = settings.fields?.["public.email"]?.trim() || "";
    const email = /^[^\s@?&#]+@[^\s@?&#]+\.[^\s@?&#]+$/.test(savedEmail) ? savedEmail : contactDefaults.email;
    for (const [selector, value] of [["[data-contact-address]", address], ["[data-contact-email]", email]]) {
      for (const element of doc.querySelectorAll(selector)) {
        const icon = element.querySelector('[aria-hidden="true"]');
        element.replaceChildren(...(icon ? [icon] : []), doc.createTextNode(" " + value));
        if (element.matches("a")) element.href = "mailto:" + email;
      }
    }
    const form = doc.querySelector("#quote-form");
    if (!form.dataset.emailFallback && email !== contactDefaults.email) form.dataset.emailFallback = email;
    const phone = doc.querySelector('.footer-contact a[href^="tel:"]');
    if (phone?.getAttribute("href") === "tel:+926668880000") phone.hidden = true;
  }

  function webUrl(value) {
    try {
      const url = new URL(value);
      return /^https?:$/.test(url.protocol) && !url.username && !url.password ? url : null;
    } catch { return null; }
  }

  function portfolioItems(settings) {
    try {
      const items = JSON.parse(settings.fields?.["portfolio.items"] || "[]");
      return Array.isArray(items) ? items.filter(item => item && /^[a-f0-9-]{36}$/.test(item.id) &&
        typeof item.name === "string" && webUrl(item.url)) : [];
    } catch { return []; }
  }

  const portfolioBrands = [
    ["Global Bikes Limited", "https://globalbikeslimited.co.uk/", "global-bikes.png"],
    ["Global Vehicle Management", "https://globalvehiclemanagement.co.uk/", "global-vehicle-management.png"],
    ["Metro Scooters", "https://metroscooters.co.uk/", "metro-scooters.svg"],
    ["Alpha Car Hire", "https://www.alphacarhire.co.uk/credit-car-hire/", "alpha-car-hire.svg"],
    ["Siyana Al Khobar Co.", "https://siyanaalkhobarco.com/", "siyana-al-khobar.webp"]
  ].map(([name, url, file]) => ({ name, url, logo: "assets/portfolio-" + file }));
  function portfolioBrand(url) {
    const host = value => webUrl(value)?.hostname.replace(/^www\./, "");
    return portfolioBrands.find(brand => host(brand.url) === host(url));
  }

  function portfolioLogo(item) {
    if (item.logo === "assets/portfolio-siyana-al-khobar.png") return "assets/portfolio-siyana-al-khobar.webp";
    if (item.logo && validUrl(item.logo, true)) return item.logo;
    return portfolioBrand(item.url)?.logo || "https://www.google.com/s2/favicons?sz=64&domain=" +
      encodeURIComponent(webUrl(item.url).hostname);
  }

  function applyLogo(doc, settings) {
    const logo = settings.fields?.["brand.logo"];
    if (!logo || !validUrl(logo, true)) {
      for (const image of doc.querySelectorAll("img[data-brand-mark]")) {
        const placeholder = doc.createElement("i");
        placeholder.className = "admin-brand-mark";
        placeholder.setAttribute("data-brand-mark", "");
        placeholder.setAttribute("aria-hidden", "true");
        image.replaceWith(placeholder);
      }
      for (const icon of doc.querySelectorAll(".team-share svg")) {
        const mark = doc.createElement("i");
        mark.className = "team-default-logo";
        icon.replaceWith(mark);
      }
      return;
    }
    for (const mark of doc.querySelectorAll(".brand i, .testimonial-intro .eyebrow > span, .team-share svg, [data-brand-mark]")) {
      if (mark.matches("img")) {
        mark.src = logo;
        continue;
      }
      const image = doc.createElement("img");
      image.className = "shared-brand-logo";
      if (mark.hasAttribute("data-brand-mark")) image.setAttribute("data-brand-mark", "");
      image.src = logo;
      image.alt = "";
      mark.replaceWith(image);
    }
  }

  function applyPortfolioAndSocial(doc, settings) {
    const social = doc.querySelector(".footer-social");
    social.replaceChildren();
    for (const [id, [label, symbol]] of Object.entries(socialPlatforms)) {
      const url = webUrl(settings.fields?.["social." + id]);
      if (!url) continue;
      const link = doc.createElement("a");
      link.href = url.href;
      link.setAttribute("aria-label", label);
      link.textContent = symbol;
      social.append(link);
    }
    social.hidden = !social.childElementCount;
    const items = portfolioItems(settings);
    const portfolio = doc.querySelector("#portfolio");
    portfolio.querySelector(".portfolio-empty").hidden = Boolean(items.length);
    for (const item of items) {
      const url = webUrl(item.url);
      const link = doc.createElement(item.offline === true ? "article" : "a");
      if (item.offline !== true) link.href = url.href;
      link.className = "portfolio-card";
      const mark = doc.createElement("span");
      mark.className = "portfolio-logo";
      mark.setAttribute("aria-hidden", "true");
      mark.textContent = item.name.trim().split(/\s+/).slice(0, 2).map(word => word[0]).join("").toUpperCase();
      const logo = doc.createElement("img");
      logo.alt = "";
      logo.loading = "lazy";
      logo.decoding = "async";
      logo.addEventListener("error", () => { logo.hidden = true; });
      logo.src = portfolioLogo(item);
      mark.append(logo);
      const name = doc.createElement("strong");
      name.textContent = item.name;
      const address = doc.createElement("span");
      address.textContent = item.offline === true ? "Website temporarily unavailable" : url.hostname;
      link.append(mark, name, address);
      portfolio.querySelector(".portfolio-grid").append(link);
    }
  }
  const serviceMedia = {
    "digital-marketing": "marketing", "app-development": "app", "website-design": "web",
    chatbots: "chat", "forex-trading-bots": "forex", "software-development": "software"
  };
  const serviceHighlights = {
    youtube: ["Channel Setup & Branding", "Content & Upload Planning", "Video Titles & Thumbnails", "YouTube Analytics"],
    seo: ["Technical SEO & Keyword Research", "On-Page & Off-Page SEO", "Generative Engine Optimization (GEO)", "Answer Engine Optimization (AEO)"]
  };

  function serviceStarter(title) {
    const starters = [
      [/\byoutube\b/i, "youtube", "▶", "Manage your YouTube channel with a consistent publishing plan.", "Plan video topics and schedules, optimize titles and descriptions, and use YouTube Analytics to improve future uploads.", "Manage and grow your YouTube channel"],
      [/\bllms?\b/i, "seo", "⌕", "SEO improves search rankings, GEO helps AI tools cite your content, and AEO makes your answers easier to surface.", "Audit technical SEO, improve page structure and structured data, and create clear, source-backed content that search engines and AI systems can understand.", "Improve search and AI visibility"],
      [/\b(seo|search optimi[sz]ation)\b/i, "marketing", "◎", "Make it easier for customers to find your business in search.", "Review search performance, improve priority pages, and fix technical issues that affect discoverability.", "Improve search visibility"],
      [/\b(marketing|advertising|social media)\b/i, "marketing", "◎", "Reach the customers most likely to need your services.", "Review audience and campaign data, then plan improvements to content and distribution.", "Grow your digital reach"],
      [/\b(apps?|mobile|android|ios)\b/i, "app", "▤", "Build an app around the tasks your users need to complete.", "Plan the main screens, build a working prototype, and test it on the devices your customers use.", "Build mobile and web apps"],
      [/\b(websites?|web design|web development|landing pages?)\b/i, "web", "◫", "Create a website that helps visitors find what they need and take action.", "Plan the pages, design responsive layouts, and test the site on phones and desktops.", "Design and develop websites"],
      [/\b(chatbots?|chat assistants?)\b/i, "chat", "▱", "Handle routine questions and route complex requests to your team.", "Design conversation flows and test how the bot responds to common questions and handoffs.", "Automate customer conversations"],
      [/\b(forex|trading bots?)\b/i, "forex", "↗", "Automate a rule-based strategy and test it before going live.", "Define trading rules and review the bot’s behavior with historical data and a demo account.", "Build rule-based trading bots"],
      [/\b(software|automation|integrations?)\b/i, "software", "⌘", "Build tools that fit the way your team works.", "Map the workflow, develop the required features, and test them with the people who will use them.", "Develop custom software"]
    ];
    const match = starters.find(([pattern]) => pattern.test(title));
    if (!match) return {
      icon: "◇", description: title + " tailored to your project.",
      details: "Tell us what you want to achieve and what you already have in place. We’ll discuss the scope and next steps for " + title + ".",
      action: "Explore " + title
    };
    const [, media, icon, description, details, action] = match;
    return { media, icon, description, details, action };
  }

  function serviceEnabled(settings, id) {
    return settings.fields?.["service.enabled." + id] !== "off";
  }

  function videoUrl(value) {
    if (!value) return true;
    try {
      return /^https?:$/.test(new URL(value, "http://127.0.0.1:4173").protocol);
    } catch {
      return false;
    }
  }
  const textSelector = "h1,h2,h3,h4,em,p,small,a,li,button,summary,label,option,strong,blockquote,figcaption span,.eyebrow,.topbar span,.metric-copy > span";
  const backgrounds = [
    ["home", "Hero background", "--hero-image", "assets/hero-studio.jpg"],
    ["quote", "Quote section photo", "--quote-image", "assets/quote-studio.jpg"],
    ["services", "Gold card strip photo", "--card-strip-image", "assets/development.jpg"]
  ];

  function validUrl(value, image = false) {
    if (image && value === "") return true;
    if (image && /^data:image\/(png|jpeg|webp|gif);base64,[a-z0-9+/=]+$/i.test(value)) return true;
    try {
      const url = new URL(value, "http://127.0.0.1:4173/");
      return (image ? ["http:", "https:"] : ["http:", "https:", "mailto:", "tel:"]).includes(url.protocol);
    } catch {
      return false;
    }
  }

  function teamMembers(settings) {
    try {
      const members = JSON.parse(settings.fields?.["team.members"] || "[]");
      if (!Array.isArray(members)) return [];
      return members.filter(member => member && /^[a-f0-9-]{36}$/.test(member.id) &&
        typeof member.name === "string" && typeof member.role === "string" &&
        typeof member.photo === "string" && validUrl(member.photo, true));
    } catch {
      return [];
    }
  }

  function removedItems(settings, key) {
    try {
      const ids = JSON.parse(settings.fields?.[key] || "[]");
      return new Set(Array.isArray(ids) ? ids.filter(id => typeof id === "string") : []);
    } catch {
      return new Set();
    }
  }

  function extraServices(settings) {
    try {
      const items = JSON.parse(settings.fields?.["services.items"] || "[]");
      return Array.isArray(items) ? items.filter(item => item && /^[a-f0-9-]{36}$/.test(item.id) &&
        ["title", "icon", "description", "details"].every(key => typeof item[key] === "string")) : [];
    } catch {
      return [];
    }
  }

  function applyServiceCards(doc, settings) {
    const grid = doc.querySelector("#services .cards");
    const menu = doc.querySelector("#service-links");
    const select = doc.querySelector('#quote-form select[name="service"]');
    const removed = removedItems(settings, "services.removed");
    const defaults = [...grid.children];
    const template = defaults[0];
    defaults.forEach(card => {
      if (!removed.has(card.id) && serviceEnabled(settings, card.id)) return;
      card.remove();
      for (const link of doc.querySelectorAll("a[href^='#']")) {
        if (link.getAttribute("href") === "#" + card.id) link.remove();
      }
    });
    for (const item of extraServices(settings)) {
      const id = "service-" + item.id;
      if (!serviceEnabled(settings, id)) continue;
      const card = template.cloneNode(true);
      card.id = id;
      const starter = serviceStarter(item.title);
      if (starter.media) card.dataset.media = starter.media;
      else card.classList.add("service-custom-background");
      card.dataset.serviceAction = starter.action;
      card.querySelector("h3").textContent = item.title;
      card.querySelector(".card-icon").textContent = item.icon;
      card.querySelector(":scope > p").textContent = item.description;
      const list = card.querySelector("details ul");
      const highlights = serviceHighlights[starter.media];
      if (highlights) {
        list.replaceChildren(...highlights.map(text => {
          const bullet = doc.createElement("li");
          bullet.textContent = text;
          return bullet;
        }));
      } else {
        list.remove();
      }
      card.querySelector("details p").textContent = item.details;
      grid.append(card);
    }
    const placeholder = select.options[0];
    select.replaceChildren(placeholder);
    menu.replaceChildren();
    const actions = [];
    const activeIds = new Set();
    [...grid.children].forEach((card, index) => {
      activeIds.add(card.id);
      card.querySelector(".card-number").textContent = String(index + 1).padStart(2, "0");
      const clip = settings.fields?.["media.video." + card.id];
      if (clip && videoUrl(clip)) card.dataset.clip = clip;
      const title = card.querySelector("h3").textContent.trim();
      const link = doc.createElement("a");
      link.href = "#" + card.id;
      link.textContent = title;
      menu.append(link);
      const option = doc.createElement("option");
      option.textContent = title;
      select.append(option);
      actions.push(settings.fields?.["service.action." + card.id]?.trim() || serviceActions[card.id] || card.dataset.serviceAction);
    });
    placeholder.selected = true;
    if (select.options.length === 1) {
      const option = doc.createElement("option");
      option.textContent = "Other inquiry";
      select.append(option);
    }
    if (!menu.childElementCount) menu.closest(".nav-group").hidden = true;
    for (const summary of doc.querySelectorAll(".service-summary")) {
      summary.hidden = !actions.length;
      summary.textContent = actions.join(" · ");
    }
    const defaultIds = new Set(defaults.map(card => card.id));
    for (const label of doc.querySelectorAll(".review-card figcaption strong + span:not(.review-country)")) {
      const visibleLabels = label.textContent.split("·").map(name => name.trim()).filter(name => {
        const id = name.toLowerCase().replace(/\s+/g, "-");
        return !defaultIds.has(id) || activeIds.has(id);
      });
      label.textContent = visibleLabels.join(" · ");
      label.hidden = !visibleLabels.length;
    }
  }

  function appendTeamMembers(doc, settings) {
    const grid = doc.querySelector(".team-grid");
    for (const member of teamMembers(settings)) {
      const profile = grid.firstElementChild.cloneNode(true);
      profile.id = "team-" + member.id;
      profile.querySelector("h3").textContent = member.name;
      profile.querySelector("p").textContent = member.role;
      const photo = profile.querySelector("img");
      photo.hidden = !member.photo;
      if (member.photo) photo.src = member.photo;
      else photo.removeAttribute("src");
      photo.alt = "";
      profile.querySelector(".team-share").setAttribute("aria-label", "Share " + member.name + "’s profile");
      grid.append(profile);
    }
  }

  function extraTestimonials(settings) {
    try {
      const items = JSON.parse(settings.fields?.["about.items"] || "[]");
      return Array.isArray(items) ? items.filter(item => item && /^[a-f0-9-]{36}$/.test(item.id) &&
        ["name", "photo", "review"].every(key => typeof item[key] === "string") &&
        validUrl(item.photo, true) && /^[1-5]$/.test(item.rating)) : [];
    } catch {
      return [];
    }
  }

  function setRating(stars, rating) {
    if (!/^[1-5]$/.test(rating)) return;
    stars.textContent = "★".repeat(Number(rating)) + "☆".repeat(5 - Number(rating));
    stars.setAttribute("aria-label", rating + " out of 5 stars");
  }

  function applyTestimonials(doc, settings) {
    const track = doc.querySelector("#testimonial-track");
    const interval = settings.fields?.["about.interval"];
    if (/^(?:[1-9]|1[0-5])$/.test(interval || "")) track.dataset.intervalSeconds = interval;
    const template = track.firstElementChild;
    const services = new Map([...doc.querySelectorAll("#services .card")].map(card => [card.id, card]));
    for (const item of extraTestimonials(settings)) {
      const pending = item.draft === true;
      if (pending && item.showPending !== true) continue;
      const service = services.get(item.serviceId);
      if (item.serviceId && !service) continue;
      const card = template.cloneNode(true);
      card.id = "review-" + item.id;
      const example = item.country === "Australia"
        ? "“A clear publishing calendar can make it easier to plan uploads, refine video titles and thumbnails, and see what keeps viewers watching.”"
        : "“An SEO, GEO and AEO audit can show which pages to improve, which answers to clarify, and where to add sources that AI tools can cite.”";
      setRating(card.querySelector(".stars"), item.rating);
      if (pending) card.querySelector(".stars").setAttribute("aria-label", "Illustrative star rating");
      card.querySelector("blockquote").textContent = pending ? example : item.review;
      const reviewer = card.querySelector("figcaption strong");
      reviewer.textContent = pending
        ? (item.country === "Australia" ? "Tahlia Bennett" : "Jordan Hayes")
        : item.name;
      if (pending) {
        const label = doc.createElement("small");
        label.className = "review-name-label";
        label.textContent = "Example";
        reviewer.append(" ", label);
      }
      for (const label of card.querySelectorAll("figcaption span")) label.remove();
      const caption = card.querySelector("figcaption");
      if (service) {
        const link = doc.createElement("a");
        link.className = "review-service";
        link.href = "#" + service.id;
        link.textContent = service.querySelector("h3").textContent;
        caption.append(link);
      }
      if (item.country) {
        const country = doc.createElement("span");
        country.className = "review-country";
        const usa = item.country === "United States" && track.querySelector("#review-matthew-clarke .review-country svg");
        if (usa) country.append(usa.cloneNode(true));
        if (item.country === "Australia") {
          const icon = doc.createElement("span");
          icon.className = "review-flag-australia";
          icon.setAttribute("aria-hidden", "true");
          country.append(icon);
        }
        country.append(item.country);
        caption.append(country);
      }
      const photo = card.querySelector("img");
      photo.alt = "";
      const portrait = pending ? (item.country === "Australia" ? "assets/portrait2.jpg" : "assets/portrait3.jpg") : item.photo;
      photo.hidden = !portrait;
      if (portrait) photo.src = portrait;
      else photo.removeAttribute("src");
      track.append(card);
    }
    const removed = removedItems(settings, "about.removed");
    for (const card of [...track.children]) {
      if (removed.has(card.id)) card.remove();
    }
    if (!track.childElementCount) {
      doc.querySelector("#about").style.display = "none";
      for (const link of doc.querySelectorAll('a[href="#about"]')) link.style.display = "none";
    }
  }

  function extraSteps(settings) {
    try {
      const items = JSON.parse(settings.fields?.["process.items"] || "[]");
      return Array.isArray(items) ? items.filter(item => item && /^[a-f0-9-]{36}$/.test(item.id) &&
        ["title", "photo", "description"].every(key => typeof item[key] === "string") && validUrl(item.photo, true)) : [];
    } catch {
      return [];
    }
  }

  function applyProcessSteps(doc, settings) {
    const section = doc.querySelector("#process");
    const list = section.querySelector(".steps");
    const template = list.firstElementChild;
    const removed = removedItems(settings, "process.removed");
    for (const item of extraSteps(settings)) {
      const step = template.cloneNode(true);
      step.id = "step-" + item.id;
      step.querySelector("h3").textContent = item.title;
      step.querySelector("p").textContent = item.description;
      const photo = step.querySelector("img");
      photo.alt = "";
      photo.hidden = !item.photo;
      if (item.photo) photo.src = item.photo;
      else photo.removeAttribute("src");
      list.append(step);
    }
    for (const step of [...list.children]) {
      if (removed.has(step.id)) step.remove();
    }
    [...list.children].forEach((step, index) => {
      step.querySelector(".step-photo b").textContent = String(index + 1).padStart(2, "0");
    });
    const count = list.childElementCount;
    list.dataset.count = String(count);
    const eyebrow = section.querySelector(".eyebrow");
    const label = eyebrow.lastChild;
    if (label.nodeType === 3 && label.textContent.trim().toLowerCase() === "3 simple steps") {
      label.textContent = " " + count + (count === 1 ? " simple step" : " simple steps");
    }
    if (!count) {
      section.style.display = "none";
      for (const link of doc.querySelectorAll('a[href="#process"]')) link.style.display = "none";
    }
  }

  function fields(doc) {
    const groups = new Map(areas.map(([id, label, selector]) => {
      const root = doc.querySelector(selector);
      const list = [];
      const add = (label, type, value, apply, element) => list.push({
        id: id + "." + list.length, label, type, value, apply,
        sharedContact: Boolean(element?.closest("[data-contact-email],[data-contact-address]")),
        memberId: id === "team" ? element?.closest(".team-grid article")?.id : undefined,
        serviceId: id === "services" ? element?.closest(".card")?.id : undefined,
        reviewId: id === "about" ? element?.closest(".review-card")?.id : undefined,
        stepId: id === "process" ? element?.closest(".steps > li")?.id : undefined
      });
      if (id === "general") {
        add("Browser tab title", "text", doc.title, value => { doc.title = value; });
        const meta = doc.querySelector('meta[name="description"]');
        add("Search description", "text", meta.content, value => { meta.content = value; });
        const quoteForm = doc.querySelector("#quote-form");
        add("Form fallback email", "email", "", value => {
          if (/^[^\s@?&#]+@[^\s@?&#]+\.[^\s@?&#]+$/.test(value) && value !== contactDefaults.email) {
            quoteForm.dataset.emailFallback = value;
          }
        });
      } else {
        for (const element of root.querySelectorAll(textSelector)) {
          if (element.matches(".team-share,[data-review-step],#form-status,#quote-status,#team-share-status") ||
              element.closest("[aria-hidden=true]")) continue;
          for (const node of element.childNodes) {
            if (node.nodeType !== 3 || !/[\p{L}\p{N}]/u.test(node.textContent)) continue;
            const original = node.textContent;
            const type = id === "stats" && element.matches("strong") ? "number" : "text";
            const fieldLabel = type === "number" ? element.parentElement.querySelector("span").textContent : element.tagName.toLowerCase();
            add(fieldLabel, type, original.trim(), value => {
              if (type !== "number" || /^[1-9]\d{0,8}$/.test(value)) node.textContent = original.match(/^\s*/)[0] + value + original.match(/\s*$/)[0];
            }, element);
          }
        }
        for (const link of root.querySelectorAll("a[href]")) {
          add("Link · " + (link.getAttribute("aria-label") || link.textContent.trim()), "url", link.getAttribute("href"),
            value => { if (validUrl(value)) link.setAttribute("href", value); }, link);
        }
        for (const photo of root.querySelectorAll("img")) {
          const label = photo.closest("article, figure, li")?.querySelector("h3, strong")?.textContent || photo.getAttribute("src");
          const source = photo.getAttribute("src");
          add("Photo · " + label, "image", photo.hidden ? "" : source, value => {
            if (!validUrl(value, true)) return;
            photo.hidden = !value;
            if (value) photo.setAttribute("src", value);
            else photo.removeAttribute("src");
          }, photo);
          list.at(-1).defaultPhoto = source;
        }
        for (const input of root.querySelectorAll("[placeholder]")) {
          add("Placeholder · " + input.name, "text", input.placeholder, value => { input.placeholder = value; });
        }
      }
      for (const [section, name, variable, current] of backgrounds) {
        if (section !== id) continue;
        add(name, "image", current, value => {
          if (validUrl(value, true)) doc.documentElement.style.setProperty(variable, value ? "url(" + JSON.stringify(value) + ")" : "none");
        });
      }
      for (const photo of root.querySelectorAll("img")) {
        const label = photo.closest("article, figure, li")?.querySelector("h3, strong")?.textContent || photo.getAttribute("src");
        add("Photo description · " + label, "text", photo.alt, value => { photo.alt = value; }, photo);
      }
      if (id === "services") {
        for (const icon of root.querySelectorAll(".card-icon")) {
          add("Icon", "text", icon.textContent, value => { icon.textContent = value; }, icon);
        }
      }
      if (id === "about") {
        for (const stars of root.querySelectorAll(".review-card .stars")) {
          add("Star rating (1–5)", "rating", String(stars.textContent.split("★").length - 1), value => setRating(stars, value), stars);
        }
      }
      if (id === "stats") {
        const images = ["completed", "happy", "repeat", "team"];
        [...root.querySelectorAll(".metric-item")].forEach((card, index) => {
          add("Background photo · " + card.querySelector(".metric-copy > span").textContent,
            "image", "assets/stat-" + images[index] + ".jpg", value => {
              if (validUrl(value, true)) card.style.setProperty("--stat-photo", value ? "url(" + JSON.stringify(value) + ")" : "none");
            }, card);
        });
      }
      return [id, { label, list }];
    }));
    return groups;
  }

  function apply(doc, settings) {
    for (const { list } of fields(doc).values()) {
      for (const field of list) {
        const value = settings.fields?.[field.id];
        if (typeof value === "string") field.apply(value);
      }
    }
    for (const key of Object.keys(theme)) {
      const color = settings.theme?.[key];
      if (/^#[0-9a-f]{6}$/i.test(color || "")) doc.documentElement.style.setProperty("--" + key, color);
    }
    for (const id of Object.keys(mediaSections)) {
      const clarity = settings.fields?.["media.clarity." + id];
      if (!/^(?:100|[1-9]?\d)$/.test(clarity || "")) continue;
      const section = doc.querySelector(id === "stats" ? ".metrics" : "#" + id);
      section.style.setProperty("--media-clarity", String(Number(clarity) / 100));
    }
    const frameDuration = settings.fields?.["quote.frame-duration"];
    if (/^(?:[4-9]|[1-3]\d|4[0-5])$/.test(frameDuration || "")) {
      doc.querySelector("#quote").style.setProperty("--quote-frame-duration", frameDuration + "s");
    }
    const sections = new Map(movable.map(id => [id, doc.querySelector(id === "stats" ? ".metrics" : "#" + id)]));
    const main = doc.querySelector("main");
    for (const id of sectionOrder(settings.order)) {
      const section = sections.get(id);
      if (section) main.append(section);
    }
    for (const control of Object.keys(motion)) {
      if (settings.motion?.[control] === false) doc.documentElement.dataset[control + "Off"] = "true";
    }
    appendTeamMembers(doc, settings);
    const removed = removedItems(settings, "team.removed");
    for (const profile of doc.querySelectorAll(".team-grid article")) {
      if (removed.has(profile.id)) profile.remove();
    }
    applyServiceCards(doc, settings);
    applyTestimonials(doc, settings);
    applyProcessSteps(doc, settings);
    applyPortfolioAndSocial(doc, settings);
    applySharedContact(doc, settings);
    applyLogo(doc, settings);
    for (const id of settings.hidden || []) {
      const fixed = { header: ".header", home: ".hero-inner", contact: "footer" };
      const section = sections.get(id) || (fixed[id] ? doc.querySelector(fixed[id]) : null);
      if (!section) continue;
      section.hidden = true;
      for (const link of doc.querySelectorAll("a[href^='#']")) {
        const target = doc.getElementById(link.getAttribute("href").slice(1));
        if (section.contains(target)) link.hidden = true;
      }
    }
    for (const group of doc.querySelectorAll(".nav-group")) {
      if (!group.querySelector("a:not([hidden])")) group.hidden = true;
    }
    const footerWhatsApp = doc.querySelector(".footer-whatsapp-mark");
    const whatsappIcon = doc.querySelector(".whatsapp-button svg");
    if (footerWhatsApp && whatsappIcon) footerWhatsApp.replaceChildren(whatsappIcon.cloneNode(true));
  }
  return { fields, apply, applyLogo, theme, motion, sectionOrder, validUrl, videoUrl, webUrl, mediaSections, serviceMedia, serviceActions, serviceStarter, serviceEnabled, socialPlatforms, portfolioItems, portfolioBrands, portfolioBrand, portfolioLogo, teamMembers, extraServices, extraTestimonials, extraSteps, removedItems, contactDefaults };
})();

const settingsData = document.querySelector("#site-settings-data");
if (settingsData) {
  siteEditor.apply(document, JSON.parse(settingsData.textContent));
}
