/* =========================================================
   SCREEN MONK — oauth-consent.js

   Custom OAuth 2.0 PKCE consent page powered by Clerk's
   official @clerk/clerk-js (v6) and @clerk/ui (v1) SDKs.

   Preserves:
     - All OAuth 2.0 PKCE query parameters (client_id,
       redirect_uri, response_type, scope, state,
       code_challenge, code_challenge_method)
     - Clerk's official <OAuthConsent /> scope disclosure,
       Allow/Deny form submission, and desktop callback
     - Account visibility + "Use another account" switching
       for both single-session and multi-session Google /
       email authentication
   ========================================================= */
(function () {
  "use strict";

  // Redirect vercel.app alias to canonical custom domain so Clerk's
  // first-party session cookies and Origin match the production issuer.
  if (window.location.hostname === "screenmonk.vercel.app") {
    window.location.replace(
      "https://screenmonk.srinivasjangiti.in/oauth-consent" + window.location.search
    );
    return;
  }

  var isLocalHost =
    window.location.hostname === "localhost" ||
    window.location.hostname === "127.0.0.1";

  function readMeta(name, fallback) {
    var el = document.querySelector('meta[name="' + name + '"]');
    var val = el ? el.getAttribute("content") : "";
    return val ? val.trim() : fallback || "";
  }

  var PUBLISHABLE_KEY = isLocalHost
    ? readMeta("clerk-publishable-key-dev")
    : readMeta("clerk-publishable-key-prod");
  var CLERK_JS_VERSION = readMeta("clerk-js-version", "6");
  var CLERK_UI_VERSION = readMeta("clerk-ui-version", "1");

  function decodeClerkInstance(pk) {
    var m = /^pk_(test|live)_(.+)$/.exec(pk || "");
    if (!m) return null;
    try {
      return atob(m[2]).replace(/\$$/, "");
    } catch (_) {
      return null;
    }
  }

  var clerkInstance = decodeClerkInstance(PUBLISHABLE_KEY);

  // -------- DOM elements --------

  var titleEl = document.getElementById("consentTitle");
  var ledeEl = document.getElementById("consentLede");
  var loadingEl = document.getElementById("consentLoading");
  var errorEl = document.getElementById("consentError");
  var accountSectionEl = document.getElementById("consentAccount");
  var accountProviderEl = document.getElementById("accountProvider");
  var accountAvatarEl = document.getElementById("accountAvatar");
  var accountInitialsEl = document.getElementById("accountInitials");
  var accountNameEl = document.getElementById("accountName");
  var accountEmailEl = document.getElementById("accountEmail");
  var accountSwitcherEl = document.getElementById("accountSwitcher");
  var accountSwitcherListEl = document.getElementById("accountSwitcherList");
  var useAnotherBtn = document.getElementById("useAnotherAccountBtn");
  var consentMountEl = document.getElementById("clerk-oauth-consent");
  var signinMountEl = document.getElementById("clerk-signin");

  function setLoading(on, message) {
    if (!loadingEl) return;
    loadingEl.hidden = !on;
    if (message) {
      var span = loadingEl.querySelector("span:last-child");
      if (span) span.textContent = message;
    }
  }

  function showError(message) {
    setLoading(false);
    if (accountSectionEl) accountSectionEl.hidden = true;
    if (consentMountEl) consentMountEl.hidden = true;
    if (signinMountEl) signinMountEl.hidden = true;
    if (errorEl) {
      errorEl.textContent = message;
      errorEl.hidden = false;
    }
  }

  function clearError() {
    if (errorEl) {
      errorEl.textContent = "";
      errorEl.hidden = true;
    }
  }

  // -------- Validate OAuth 2.0 PKCE parameters --------

  var params = new URLSearchParams(window.location.search);
  var clientId = (params.get("client_id") || "").trim();
  var redirectUri = (params.get("redirect_uri") || "").trim();
  var responseType = (params.get("response_type") || "").trim();
  var state = (params.get("state") || "").trim();
  var codeChallenge = (params.get("code_challenge") || "").trim();
  var codeChallengeMethod = (params.get("code_challenge_method") || "").trim();

  function validateOAuthParams() {
    if (!clientId || !redirectUri) {
      return (
        "Open this page from the Screen Monk Windows app to sign in and authorize your account."
      );
    }

    var parsedRedirect;
    try {
      parsedRedirect = new URL(redirectUri);
    } catch (_) {
      return "This authorization link is invalid. Please restart sign-in from the Screen Monk app.";
    }

    if (
      parsedRedirect.protocol !== "screenmonk:" &&
      parsedRedirect.protocol !== "https:" &&
      !(isLocalHost && parsedRedirect.protocol === "http:")
    ) {
      return "This authorization link is not supported. Please restart sign-in from the Screen Monk app.";
    }

    if (responseType && responseType !== "code") {
      return "This authorization request is invalid. Please restart sign-in from the Screen Monk app.";
    }

    if (parsedRedirect.protocol === "screenmonk:") {
      if (!state || !codeChallenge || codeChallengeMethod !== "S256") {
        return "This authorization request is incomplete or expired. Please restart sign-in from the Screen Monk app.";
      }
    }

    return null;
  }

  var paramError = validateOAuthParams();
  if (paramError) {
    showError(paramError);
    return;
  }

  if (!clerkInstance) {
    showError("Authentication is not configured for this environment.");
    return;
  }

  // -------- Load @clerk/ui and @clerk/clerk-js officially --------

  function loadScript(src, attrs) {
    return new Promise(function (resolve, reject) {
      var s = document.createElement("script");
      s.src = src;
      s.async = true;
      s.crossOrigin = "anonymous";
      if (attrs) {
        Object.keys(attrs).forEach(function (k) {
          s.setAttribute(k, attrs[k]);
        });
      }
      s.onload = function () { resolve(); };
      s.onerror = function () { reject(new Error("Failed to load " + src)); };
      document.head.appendChild(s);
    });
  }

  var clerkBase = "https://" + clerkInstance;
  var uiScriptUrl = clerkBase + "/npm/@clerk/ui@" + CLERK_UI_VERSION + "/dist/ui.browser.js";
  var jsScriptUrl = clerkBase + "/npm/@clerk/clerk-js@" + CLERK_JS_VERSION + "/dist/clerk.browser.js";

  // -------- Clerk Appearance seamlessly integrated into Apple-inspired light card --------

  var appearance = {
    variables: {
      colorPrimary: "#1d1d1f",
      colorPrimaryForeground: "#ffffff",
      colorBackground: "#ffffff",
      colorInput: "#ffffff",
      colorInputForeground: "#1d1d1f",
      colorForeground: "#1d1d1f",
      colorMutedForeground: "#6e6e73",
      colorBorder: "rgba(0, 0, 0, 0.09)",
      colorDanger: "#c93b3b",
      colorWarning: "#9a6700",
      borderRadius: "10px",
      fontFamily: '-apple-system, BlinkMacSystemFont, "SF Pro Text", "Jost", "Segoe UI", system-ui, sans-serif',
      fontSize: "14px"
    },
    elements: {
      cardBox: {
        boxShadow: "none",
        width: "100%",
        maxWidth: "100%",
        backgroundColor: "transparent"
      },
      card: {
        backgroundColor: "transparent",
        border: "none",
        boxShadow: "none",
        padding: "0",
        gap: "10px"
      },
      logoGroup: {
        display: "none"
      },
      header: {
        gap: "3px",
        textAlign: "left"
      },
      headerTitle: {
        fontFamily: '-apple-system, BlinkMacSystemFont, "SF Pro Display", "Jost", system-ui, sans-serif',
        fontWeight: "600",
        fontSize: "17px",
        letterSpacing: "-0.02em",
        lineHeight: "1.25",
        color: "#1d1d1f"
      },
      headerSubtitle: {
        color: "#6e6e73",
        fontSize: "13px",
        lineHeight: "1.4"
      },
      listGroup: {
        borderColor: "rgba(0, 0, 0, 0.08)",
        borderRadius: "10px",
        backgroundColor: "#faf9f6"
      },
      listGroupHeader: {
        backgroundColor: "#f5f4f0",
        padding: "7px 12px"
      },
      listGroupContent: {
        backgroundColor: "#ffffff"
      },
      listGroupItem: {
        padding: "6px 12px"
      },
      alert: {
        padding: "7px 11px",
        borderRadius: "10px",
        fontSize: "12px"
      },
      footer: {
        background: "transparent",
        borderTop: "none",
        padding: "2px 0 0",
        marginTop: "0"
      },
      footerActionLink: {
        color: "#0066cc",
        fontWeight: "500",
        "&:hover": { color: "#004499" }
      },
      formButtonPrimary: {
        backgroundColor: "#1d1d1f",
        color: "#ffffff",
        fontWeight: "500",
        letterSpacing: "-0.01em",
        fontSize: "13.5px",
        minHeight: "38px",
        borderRadius: "10px",
        boxShadow: "none",
        "&:hover": { backgroundColor: "#333336" }
      },
      socialButtonsBlockButton: {
        backgroundColor: "#ffffff",
        border: "1px solid rgba(0, 0, 0, 0.12)",
        color: "#1d1d1f",
        borderRadius: "10px",
        "&:hover": {
          backgroundColor: "#f5f4f0",
          borderColor: "rgba(0, 0, 0, 0.22)"
        }
      }
    }
  };

  // -------- UI state controller --------

  var activeMode = null; // "consent" | "signin" | "signup"
  var activeSessionId = null;
  var switching = false;
  var forceSelectAccountMode = false;

  function getUserEmail(user) {
    if (!user) return "";
    if (user.primaryEmailAddress && user.primaryEmailAddress.emailAddress) {
      return user.primaryEmailAddress.emailAddress;
    }
    if (Array.isArray(user.emailAddresses) && user.emailAddresses.length > 0) {
      return user.emailAddresses[0].emailAddress || "";
    }
    return "";
  }

  function getUserDisplayName(user, email) {
    if (!user) return "";
    var full = [user.firstName, user.lastName].filter(Boolean).join(" ").trim();
    if (full) return full;
    if (user.fullName) return user.fullName;
    if (user.username) return user.username;
    if (email) return email.split("@")[0];
    return "Screen Monk Account";
  }

  function getInitials(name, email) {
    var source = (name || email || "SM").trim();
    var parts = source.split(/\s+/).filter(Boolean);
    if (parts.length >= 2) {
      return (parts[0][0] + parts[1][0]).toUpperCase();
    }
    return source.slice(0, 2).toUpperCase();
  }

  function getProviderLabel(user) {
    if (!user || !Array.isArray(user.externalAccounts)) return "Email";
    for (var i = 0; i < user.externalAccounts.length; i++) {
      var ext = user.externalAccounts[i];
      if (ext && ext.provider === "google") return "Google";
    }
    return "Email";
  }

  function renderSelectedAccount(clerk) {
    var user = clerk.user;
    if (!user) return;

    var email = getUserEmail(user);
    var name = getUserDisplayName(user, email);
    var provider = getProviderLabel(user);

    if (accountNameEl) accountNameEl.textContent = name;
    if (accountEmailEl) accountEmailEl.textContent = email || user.id;

    if (accountProviderEl) {
      accountProviderEl.textContent = provider;
      accountProviderEl.hidden = false;
    }

    if (accountAvatarEl && accountInitialsEl) {
      if (user.imageUrl && user.hasImage !== false) {
        accountAvatarEl.src = user.imageUrl;
        accountAvatarEl.alt = name;
        accountAvatarEl.hidden = false;
        accountInitialsEl.hidden = true;
      } else {
        accountAvatarEl.hidden = true;
        accountInitialsEl.textContent = getInitials(name, email);
        accountInitialsEl.hidden = false;
      }
    }

    // Multi-session switcher when the Clerk instance has multiple signed-in sessions
    if (accountSwitcherEl && accountSwitcherListEl) {
      var sessions = (clerk.client && Array.isArray(clerk.client.sessions))
        ? clerk.client.sessions.filter(function (s) {
            return s && s.id && s.status === "active" && s.user && (!clerk.session || s.id !== clerk.session.id);
          })
        : [];

      accountSwitcherListEl.innerHTML = "";
      if (sessions.length > 0) {
        sessions.forEach(function (sess) {
          var sEmail = getUserEmail(sess.user);
          var sName = getUserDisplayName(sess.user, sEmail);
          var btn = document.createElement("button");
          btn.type = "button";
          btn.className = "consent__switcher-item";
          btn.textContent = sEmail ? sName + " (" + sEmail + ")" : sName;
          btn.addEventListener("click", function () {
            switchToExistingSession(clerk, sess.id);
          });
          accountSwitcherListEl.appendChild(btn);
        });
        accountSwitcherEl.hidden = false;
      } else {
        accountSwitcherEl.hidden = true;
      }
    }
  }

  function safeUnmountConsent(clerk) {
    if (consentMountEl && activeMode === "consent") {
      try {
        clerk.unmountOAuthConsent(consentMountEl);
      } catch (_) {
        /* ignore if already unmounted */
      }
    }
  }

  function safeUnmountSignIn(clerk) {
    if (signinMountEl && activeMode === "signin") {
      try {
        clerk.unmountSignIn(signinMountEl);
      } catch (_) {
        /* ignore if already unmounted */
      }
    }
    if (signinMountEl && activeMode === "signup") {
      try {
        clerk.unmountSignUp(signinMountEl);
      } catch (_) {
        /* ignore if already unmounted */
      }
    }
  }

  function getCleanConsentUrl() {
    var cleanParams = new URLSearchParams(window.location.search);
    cleanParams.delete("sm_mode");
    var qs = cleanParams.toString();
    return window.location.origin + window.location.pathname + (qs ? "?" + qs : "");
  }

  function showConsentView(clerk) {
    clearError();
    setLoading(false);

    if (window.location.search.indexOf("sm_mode=") !== -1) {
      window.history.replaceState(null, "", getCleanConsentUrl());
    }

    if (activeMode === "consent" && clerk.session && clerk.session.id === activeSessionId) {
      return;
    }

    safeUnmountSignIn(clerk);
    if (signinMountEl) signinMountEl.hidden = true;

    document.title = "Authorize Screen Monk — Screen Monk";

    renderSelectedAccount(clerk);
    if (accountSectionEl) accountSectionEl.hidden = false;
    if (useAnotherBtn) {
      useAnotherBtn.disabled = false;
      useAnotherBtn.textContent = "Use another account";
    }

    if (consentMountEl) {
      safeUnmountConsent(clerk);
      consentMountEl.innerHTML = "";
      consentMountEl.hidden = false;
      clerk.mountOAuthConsent(consentMountEl, {
        appearance: appearance
      });
    }

    activeMode = "consent";
    activeSessionId = clerk.session ? clerk.session.id : null;
  }

  function showSignInView(clerk, forceSelectAccount) {
    clearError();
    setLoading(false);
    forceSelectAccountMode = Boolean(forceSelectAccount);

    safeUnmountConsent(clerk);
    if (consentMountEl) consentMountEl.hidden = true;
    if (accountSectionEl) accountSectionEl.hidden = true;

    var isSignUpMode = new URLSearchParams(window.location.search).get("sm_mode") === "signup";
    var baseConsentUrl = getCleanConsentUrl();
    var cleanUrlObj = new URL(baseConsentUrl);
    var signUpParams = new URLSearchParams(cleanUrlObj.search);
    signUpParams.set("sm_mode", "signup");
    var signUpPathUrl = cleanUrlObj.pathname + "?" + signUpParams.toString();
    var signInPathUrl = cleanUrlObj.pathname + cleanUrlObj.search;

    document.title = isSignUpMode ? "Create account — Screen Monk" : "Sign in — Screen Monk";

    if (signinMountEl) {
      safeUnmountSignIn(clerk);
      signinMountEl.innerHTML = "";
      signinMountEl.hidden = false;

      if (isSignUpMode && typeof clerk.mountSignUp === "function") {
        clerk.mountSignUp(signinMountEl, {
          appearance: appearance,
          signInUrl: signInPathUrl,
          forceRedirectUrl: baseConsentUrl,
          fallbackRedirectUrl: baseConsentUrl,
          signInForceRedirectUrl: baseConsentUrl,
          signInFallbackRedirectUrl: baseConsentUrl
        });
        activeMode = "signup";
      } else {
        var signInProps = {
          appearance: appearance,
          signUpUrl: signUpPathUrl,
          forceRedirectUrl: baseConsentUrl,
          fallbackRedirectUrl: baseConsentUrl,
          signUpForceRedirectUrl: baseConsentUrl,
          signUpFallbackRedirectUrl: baseConsentUrl
        };
        if (forceSelectAccount) {
          signInProps.oidcPrompt = "select_account";
        }
        clerk.mountSignIn(signinMountEl, signInProps);
        activeMode = "signin";
      }
    }

    activeSessionId = null;
  }

  async function switchToExistingSession(clerk, sessionId) {
    if (switching) return;
    switching = true;
    clearError();
    setLoading(true, "Switching account\u2026");
    try {
      safeUnmountConsent(clerk);
      activeMode = null;
      await clerk.setActive({ session: sessionId });
      if (clerk.user && clerk.session) {
        showConsentView(clerk);
      } else {
        showSignInView(clerk, true);
      }
    } catch (err) {
      console.error("[Screen Monk oauth-consent] Failed to switch session:", err);
      showError("Could not switch to the selected account. Please try again.");
    } finally {
      switching = false;
    }
  }

  async function handleUseAnotherAccount(clerk) {
    if (switching) return;
    switching = true;
    clearError();

    if (useAnotherBtn) {
      useAnotherBtn.disabled = true;
      useAnotherBtn.textContent = "Switching account\u2026";
    }

    try {
      safeUnmountConsent(clerk);
      activeMode = null;
      activeSessionId = null;
      await clerk.signOut(function () {
        // Stay on /oauth-consent so OAuth PKCE query parameters remain intact.
      });
      showSignInView(clerk, true);
    } catch (err) {
      var errCode = err && err.errors && err.errors[0] && err.errors[0].code;
      if (!clerk.user || errCode === "signed_out") {
        showSignInView(clerk, true);
        return;
      }
      console.error("[Screen Monk oauth-consent] Sign out failed during account switch:", err);
      if (useAnotherBtn) {
        useAnotherBtn.disabled = false;
        useAnotherBtn.textContent = "Use another account";
      }
      showError("Could not sign out of the current session. Please retry.");
    } finally {
      switching = false;
    }
  }

  // -------- Boot --------

  async function boot() {
    try {
      await loadScript(uiScriptUrl);
      await loadScript(jsScriptUrl, { "data-clerk-publishable-key": PUBLISHABLE_KEY });

      if (!window.Clerk) {
        throw new Error("Clerk SDK did not initialize.");
      }

      await window.Clerk.load({
        ui: {
          ClerkUI: window.__internal_ClerkUICtor
        }
      });
    } catch (err) {
      console.error("[Screen Monk oauth-consent] Initialization failed:", err);
      showError("Could not load authorization controls. Please refresh or retry from Screen Monk.");
      return;
    }

    var clerk = window.Clerk;

    if (useAnotherBtn) {
      useAnotherBtn.addEventListener("click", function () {
        handleUseAnotherAccount(clerk);
      });
    }

    if (clerk.user && clerk.session) {
      showConsentView(clerk);
    } else {
      showSignInView(clerk, false);
    }

    clerk.addListener(function (resources) {
      if (switching) return;
      var user = resources && resources.user;
      var session = resources && resources.session;
      if (user && session) {
        if (activeMode !== "consent" || activeSessionId !== session.id) {
          showConsentView(clerk);
        }
      } else if (activeMode !== "signin" && activeMode !== "signup") {
        showSignInView(clerk, false);
      }
    });

    window.addEventListener("popstate", function () {
      if (switching || clerk.user) return;
      var wantsSignUp = new URLSearchParams(window.location.search).get("sm_mode") === "signup";
      if (wantsSignUp && activeMode !== "signup") {
        showSignInView(clerk, forceSelectAccountMode);
      } else if (!wantsSignUp && activeMode === "signup") {
        showSignInView(clerk, forceSelectAccountMode);
      }
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();
