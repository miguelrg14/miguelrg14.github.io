import { CONTACT_FORM_KEY, GOATCOUNTER_CODE } from "../config.js";

// Email links that copy the address, cookie-free visit counting and the
// contact form. copyText comes from ui/clipboard.js.
// The address is never written whole in the pages, so address-harvesting bots
// that read the HTML do not find it: links carry data-email="name|host" and the
// visible text has a CSS "@" (.email-at). This joins them for people.
const emailAddress = (el = document.querySelector("[data-email]")) => (el?.dataset.email || "").split("|").join("@");
function revealEmails() {
    document.querySelectorAll("[data-email]").forEach((link) => {
        link.href = `mailto:${emailAddress(link)}`;
        link.querySelectorAll(".email-at").forEach((at) => at.replaceWith("@"));
    });
}

export function initContact({ copyText }) {
    revealEmails();
    // Contact and footer email links copy the address instead of opening a mail
    // app. The toast is announced politely and reused across SPA navigations.
    const emailCopySelector = ".contact-email a[href^='mailto:'], .site-footer a[href^='mailto:'], [data-copy-email]";
    let emailCopyToast;
    let emailCopyTimer;
    function showEmailCopyStatus(message, failed = false) {
        if (!emailCopyToast) {
            emailCopyToast = document.createElement("p");
            emailCopyToast.className = "copy-toast";
            emailCopyToast.setAttribute("role", "status");
            emailCopyToast.setAttribute("aria-live", "polite");
            emailCopyToast.setAttribute("aria-atomic", "true");
            document.body.append(emailCopyToast);
        }
        emailCopyToast.textContent = message;
        emailCopyToast.classList.toggle("is-error", failed);
        emailCopyToast.classList.add("is-visible");
        clearTimeout(emailCopyTimer);
        emailCopyTimer = setTimeout(() => {
            emailCopyToast.classList.remove("is-visible");
        }, 2600);
    }

    document.addEventListener("click", (event) => {
        const link = event.target.closest?.(emailCopySelector);
        if (!link) return;
        event.preventDefault();
        const href = link.dataset.copyEmail ? `mailto:${link.dataset.copyEmail.split("|").join("@")}` : link.getAttribute("href") || "";
        let address = href.replace(/^mailto:/i, "").split("?")[0];
        try {
            address = decodeURIComponent(address);
        } catch {
            // Keep the raw address if it contains a malformed escape sequence.
        }
        copyText(address).then((copied) => {
            showEmailCopyStatus(
                copied ? `Email copied: ${address}` : `Copy failed. Email: ${address}`,
                !copied
            );
        });
    });

    // Contact form: copy the message so it works without an email app installed.
    if (GOATCOUNTER_CODE && !document.querySelector("script[data-goatcounter]")) {
        const counter = document.createElement("script");
        counter.async = true;
        counter.src = "https://gc.zgo.at/count.js";
        counter.dataset.goatcounter = `https://${GOATCOUNTER_CODE}.goatcounter.com/count`;
        document.head.appendChild(counter);
        // In-site navigation swaps pages without a reload, so count those views too.
        window.addEventListener("routechange", () => {
            window.goatcounter?.count?.({ path: location.pathname + location.search });
        });
    }

    const form = document.getElementById("contact-form");
    if (form) {
        const formStatus = form.querySelector("[data-form-status]");
        const messageField = form.elements.message;
        const counter = form.querySelector("[data-message-count]");
        const syncCount = () => {
            if (!counter) return;
            const used = messageField.value.length;
            const left = messageField.maxLength - used;
            counter.textContent = left <= 100 ? `${used}/${messageField.maxLength} · ${left} left` : `${used}/${messageField.maxLength}`;
            counter.classList.toggle("near-limit", left <= 100);
        };
        messageField?.addEventListener("input", syncCount);
        syncCount();
        const report = (copied, links) => {
            formStatus.replaceChildren();
            formStatus.append(
                copied
                    ? "Message copied. "
                    : "Your message is selected: press Ctrl+C. "
            );
            formStatus.append("Opening Gmail to send it. If it didn't open, use ");
            Object.entries(links).forEach(([label, href], index, entries) => {
                const link = document.createElement("a");
                link.href = href;
                link.textContent = label;
                if (label !== "your email app") {
                    link.target = "_blank";
                    link.rel = "noopener noreferrer";
                }
                formStatus.append(link);
                if (index < entries.length - 1) {
                    formStatus.append(index < entries.length - 2 ? ", " : " or ");
                }
            });
            formStatus.append(".");
            formStatus.classList.toggle("is-error", !copied);
            if (!copied) {
                form.elements.message.focus();
                form.elements.message.select();
            }
        };
        if (CONTACT_FORM_KEY && formStatus) {
            formStatus.textContent = "Your message goes straight to my inbox.";
        }
        // Direct sending through Web3Forms; any failure falls back to the email apps below.
        const sendDirect = async (name, email, message) => {
            const submit = form.querySelector("[type='submit']");
            submit.disabled = true;
            formStatus.classList.remove("is-error");
            formStatus.textContent = "Sending…";
            try {
                const response = await fetch("https://api.web3forms.com/submit", {
                    method: "POST",
                    headers: { "Content-Type": "application/json", Accept: "application/json" },
                    body: JSON.stringify({
                        access_key: CONTACT_FORM_KEY,
                        subject: `Portfolio message from ${name}`,
                        from_name: name,
                        name,
                        // Web3Forms uses this as the reply-to address.
                        ...(email ? { email } : {}),
                        message
                    })
                });
                const result = await response.json().catch(() => ({}));
                if (!response.ok || result.success === false) throw new Error(result.message || "Send failed");
                form.reset();
                syncCount();
                formStatus.textContent = "Message sent. Thanks, I'll get back to you soon.";
                return true;
            } catch {
                return false;
            } finally {
                submit.disabled = false;
            }
        };
        form.addEventListener("submit", async (event) => {
            event.preventDefault();
            const name = form.elements.name.value.trim();
            const email = form.elements.email?.value.trim() || "";
            const message = form.elements.message.value.trim();
            if (CONTACT_FORM_KEY && await sendDirect(name, email, message)) return;
            const text = `Message from ${name}${email ? ` <${email}>` : ""}\n\n${message}`;
            const subject = encodeURIComponent(`Message from ${name}`);
            const body = encodeURIComponent(text);
            const to = emailAddress();
            const links = {
                Gmail: `https://mail.google.com/mail/?view=cm&fs=1&to=${to}&su=${subject}&body=${body}`,
                Outlook: `https://outlook.live.com/owa/?path=/mail/action/compose&to=${to}&subject=${subject}&body=${body}`,
                "your email app": `mailto:${to}?subject=${subject}&body=${body}`
            };
            copyText(text).then((copied) => report(copied, links));
            window.open(links.Gmail, "_blank", "noopener,noreferrer");
        });
    }
}
