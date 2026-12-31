import { adminPortal, api, lockWarning, memberFields, memberValues } from "./members.js";
import { passwordRules, strongPassword } from "./member-fields.js";

// Where UF mail may have put our message.
const findEmail = (t) => `<div class="auth-find"><strong>${t("Can’t find the email? Check your Junk Mail.", "找不到邮件？请查看“垃圾邮件”（Junk Mail）。")}</strong>
  <p>${t("Look for accounts@ufcsa.org. If it isn’t there, open", "发件人是 accounts@ufcsa.org。如果还是没有，请打开")} <a href="https://security.microsoft.com/quarantine" target="_blank" rel="noopener">${t("Microsoft Quarantine", "微软隔离邮件")}</a>${t(", where UF may hold it, and choose Release.", "，佛大可能把邮件拦在那里，点 Release 即可收到。")}</p></div>`;

export function editorResetLink() {
  const fragment = new URLSearchParams(location.hash.slice(1));
  if (fragment.has("reset") && fragment.has("email"))
    return { token: fragment.get("reset"), email: fragment.get("email") };
  return null;
}

const eye = `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/><path class="eye-slash" d="M4 4l16 16"/></svg>`;

// The step after signing up, and for anyone whose profile isn't finished yet.
export function showProfileSetup(form, title, t, me, done) {
  form.closest("section").classList.add("registration");
  title.textContent = t("Complete your profile", "完善个人资料");
  form.innerHTML = `<p>${t("Your account is ready. Tell us about yourself to start using it.", "账号已创建，请填写个人资料后开始使用。")}</p>${lockWarning(t)}
    ${memberFields(t, me.profile)}<button class="btn">${t("Save and continue", "保存并继续")}</button><div role="alert"></div>`;
  form.querySelector("input:not([readonly])")?.focus();
  form.onsubmit = async (event) => {
    event.preventDefault();
    const submit = form.querySelector(".btn"), alert = form.querySelector('[role="alert"]');
    if (submit.disabled) return;
    submit.disabled = true;
    alert.textContent = "";
    try {
      await api("me", { ...me.profile, ...memberValues(Object.fromEntries(new FormData(form)), me.profile) });
      await done();
    } catch (error) {
      alert.textContent = {
        profile: t("Complete all required profile fields.", "请填写必填资料。"),
        locked: t("Some of these details were already saved and can’t be changed. Reload the page.", "部分资料已保存，无法修改，请刷新页面。"),
        denied: t("Sign in again to continue.", "请重新登录。"),
        limit: t("Too many attempts. Wait a minute and try again.", "尝试次数过多，请稍等一分钟再试。"),
      }[error.message] || t("Request failed. Try again.", "请求失败，请重试。");
      submit.disabled = false;
    }
  };
}

export function showEditorAuth(
  form,
  title,
  t,
  signedIn,
  notice = "",
  state = {},
) {
  const external = state.external === true && !adminPortal;
  let { mode = "login", signup, reset } = state;
  const link = editorResetLink();
  if (link) {
    reset = link;
    mode = "reset";
    history.replaceState(null, "", location.pathname + location.search);
  }

  const passwordField = (label, name, attributes) =>
    `<label>${label}<span class="password-field"><input name="${name}" type="password" required ${attributes}><button type="button" data-eye aria-pressed="false" aria-label="${t("Show password", "显示密码")}">${eye}</button></span></label>`;
  const newPassword =
    passwordField(
      t("New password", "新密码"),
      "password",
      'autocomplete="new-password" maxlength="128" aria-describedby="password-rules"',
    ) +
    `<ul class="password-rules" id="password-rules">${passwordRules.map(([, words]) => `<li>${t(...words)}</li>`).join("")}</ul>` +
    passwordField(
      t("Confirm password", "确认密码"),
      "confirmation",
      'autocomplete="new-password" maxlength="128"',
    );
  const email = `<label>${t("Email address", "邮箱地址")}<input name="email" type="email" required maxlength="254" autocomplete="email" autocapitalize="none" spellcheck="false"></label>`;
  const pages = {
    login: {
      title: adminPortal
        ? t("Admin sign in", "管理员登录")
        : t("User sign in", "用户登录"),
      fields: `<label>${adminPortal ? t("Admin email or manager username", "管理员邮箱或主管用户名") : t("Email address", "邮箱地址")}<input name="username" ${adminPortal ? "" : 'inputmode="email"'} required maxlength="254" autocomplete="username" autocapitalize="none" spellcheck="false"></label>${passwordField(t("Password", "密码"), "password", 'autocomplete="current-password"')}`,
      button: t("Sign in", "登录"),
      actions: `${adminPortal ? "" : `<button type="button" data-mode="signup">${external ? t("Request a user account", "申请用户账号") : t("Sign Up", "注册")}</button>`}<button type="button" data-mode="forgot">${t("Forgot password?", "忘记密码？")}</button>`,
    },
    signup: {
      title: external
        ? t("Request a user account", "申请用户账号")
        : t("Sign Up", "注册"),
      fields:
        (external
          ? `<p>${t("Use a non-UF email. Verify your email to send your application for UFCSA review. You can sign in after approval.", "请使用非佛大邮箱。验证邮箱后，申请将提交给学生会审核。审核通过后即可登录。")}</p><p><a href="/account">${t("Have an @ufl.edu email? Use regular sign-up.", "有 @ufl.edu 邮箱？请使用常规注册。")}</a></p>` +
            email
          : `<p>${t("Use your @ufl.edu email. We’ll send it a code, then you’ll fill in your profile.", "请使用 @ufl.edu 邮箱。我们会发送验证码，验证后填写个人资料。")}</p>` +
            email.replace('type="email"', 'type="email" placeholder="name@ufl.edu"')) +
        (external ? lockWarning(t) + memberFields(t) : "") +
        newPassword,
      button: t("Send verification code", "发送验证码"),
    },
    verify: {
      title: t("Verify your email", "验证邮箱"),
      fields: `<p>${external ? t("Enter the code emailed to you. If you already submitted a request, wait for UFCSA to review it.", "请输入邮箱收到的验证码。如已提交申请，请等待学生会审核。") : t("Enter the code we emailed you. If you already have an account, sign in or reset your password.", "请输入邮箱收到的验证码。已有账号？请登录或重置密码。")}</p><p class="auth-sent">${t("Sent to", "已发送至")} <b></b></p>${findEmail(t)}<label>${t("Verification code", "验证码")}<input name="code" required maxlength="8" autocomplete="one-time-code" autocapitalize="characters" spellcheck="false"></label>`,
      button: external
        ? t("Verify and submit request", "验证并提交申请")
        : t("Verify and create account", "验证并创建账号"),
      actions: `<button type="button" class="auth-resend">${t("Send a new code", "重新发送验证码")}</button><button type="button" data-mode="signup">${t("Start again", "重新开始")}</button>`,
    },
    forgot: {
      title: t("Forgot password", "忘记密码"),
      fields: email,
      button: t("Send reset link", "发送重置链接"),
    },
    reset: {
      title: t("Reset password", "重置密码"),
      fields: newPassword,
      button: t("Set new password", "设置新密码"),
    },
  };
  const page = pages[mode];
  const back =
    mode === "login"
      ? ""
      : `<button type="button" data-mode="login">${t("Back to sign in", "返回登录")}</button>`;
  form.closest("section").classList.toggle("registration", external && mode === "signup");
  title.textContent = page.title;
  form.innerHTML = `${state.intro && ["login", "signup"].includes(mode) ? `<p class="auth-intro">${state.intro}</p>` : ""}${page.fields}<button class="btn">${page.button}</button>
    <div class="auth-links">${page.actions || ""}${back}</div>
    <div role="status"></div><div role="alert"></div>`;
  form.querySelector('[role="status"]').textContent = notice;

  const mailFailed = ({ reason }) => t("We couldn’t send the code to that address. Please try again later, or tell UFCSA the code below.", "验证码未能发送到该邮箱，请稍后再试，或将以下代码告知学联。") + ` ${reason || ""}`;

  function open(next, message) {
    mode = next;
    if (next !== "verify") signup = undefined;
    if (next !== "reset") reset = undefined;
    showEditorAuth(form, title, t, signedIn, message, {
      mode,
      signup,
      reset,
      external,
      intro: state.intro,
    });
    form.querySelector("input")?.focus();
  }

  for (const button of form.querySelectorAll("[data-mode]"))
    button.onclick = () => open(button.dataset.mode);
  const sentTo = form.querySelector(".auth-sent b"), resend = form.querySelector(".auth-resend");
  if (sentTo) sentTo.textContent = signup?.email || "";
  if (resend) {
    const alert = form.querySelector('[role="alert"]'), status = form.querySelector('[role="status"]'), label = resend.textContent;
    // The server sends one code a minute.
    const rest = () => {
      let left = 60;
      const tick = () => {
        resend.disabled = left > 0;
        resend.textContent = left > 0 ? `${label} (${left})` : label;
        if (left-- > 0 && resend.isConnected) setTimeout(tick, 1000);
      };
      tick();
    };
    rest();
    resend.onclick = async () => {
      resend.disabled = true;
      alert.textContent = status.textContent = "";
      try {
        const response = await fetch("/api/" + (external ? "request-signup" : "signup"), {
          method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email: signup.email }),
        });
        const result = await response.json();
        if (response.ok) {
          status.textContent = t("New code sent. Use the latest one.", "新验证码已发送，请使用最新的一个。");
          return rest();
        }
        alert.textContent = result?.error === "mail" ? mailFailed(result) : result?.error === "limit"
          ? t("Too many attempts. Wait a minute and try again.", "尝试次数过多，请稍等一分钟再试。") : t("Request failed. Try again.", "请求失败，请重试。");
      } catch {
        alert.textContent = t("Cannot reach the account service.", "无法连接账号服务。");
      }
      resend.disabled = false;
    };
  }
  const reveal = (button, shown) => {
    button.previousElementSibling.type = shown ? "text" : "password";
    button.setAttribute("aria-pressed", String(shown));
    button.setAttribute("aria-label", shown ? t("Hide password", "隐藏密码") : t("Show password", "显示密码"));
  };
  for (const button of form.querySelectorAll("[data-eye]"))
    button.onclick = () => reveal(button, button.getAttribute("aria-pressed") !== "true");
  const rules = form.querySelectorAll(".password-rules li");
  if (rules.length) form.elements.password.oninput = ({ target }) =>
    rules.forEach((rule, i) => rule.classList.toggle("is-met", passwordRules[i][0](target.value)));

  form.oninput = () => { form.querySelector('[role="alert"]').textContent = ""; };
  form.onsubmit = async (event) => {
    event.preventDefault();
    const submit = event.submitter || form.querySelector("button:not([type])");
    if (submit.disabled) return;
    const status = form.querySelector('[role="status"]');
    const alert = form.querySelector('[role="alert"]');
    const fields = Object.fromEntries(new FormData(form));
    const currentMode = mode;
    status.textContent = "";
    // Everyone signs in with a UF email, except members whose other address UFCSA approved.
    const uf = /^[^@\s]+@ufl\.edu$/i.test((fields.username ?? fields.email ?? "").trim());
    const useUF = t("You must use your @ufl.edu email to ", "必须使用 @ufl.edu 邮箱") + (currentMode === "signup" ? t("sign up.", "注册。") : t("log in.", "登录。"));
    const needsUF = !adminPortal && !external && !uf;
    if (needsUF && (currentMode === "signup" || (currentMode === "login" && !/^\S+@\S+$/.test(fields.username.trim())))) {
      alert.textContent = useUF;
      return form.querySelector("input").focus();
    }
    if ((currentMode === "signup" || currentMode === "reset") && !strongPassword(fields.password)) {
      alert.textContent = t("Your password doesn’t meet every requirement yet.", "密码尚未满足所有要求。");
      return form.elements.password.focus();
    }
    if (
      (currentMode === "signup" || currentMode === "reset") &&
      fields.password !== fields.confirmation
    ) {
      alert.textContent = t(
        "The passwords must match.",
        "两次输入的密码必须相同。",
      );
      return;
    }
    const route = {
      login: "login",
      signup: external ? "request-signup" : "signup",
      verify: external ? "verify-request" : "verify-email",
      forgot: "forgot-password",
      reset: "reset-password",
    };
    for (const button of form.querySelectorAll("[data-eye]")) reveal(button, false);
    const payload = { ...fields, portal: adminPortal ? "admin" : "student" };
    if (currentMode === "signup") {
      delete payload.password;
      delete payload.confirmation;
    }
    if (currentMode === "verify") Object.assign(payload, signup);
    if (currentMode === "reset") Object.assign(payload, reset);
    const buttons = [...form.querySelectorAll("button")];
    for (const button of buttons) button.disabled = true;
    alert.textContent = "";
    status.textContent = "";

    try {
      const response = await fetch("/api/" + route[currentMode], {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const result = await response.json();
      if (!response.ok) {
        const errors = {
          student: t(
            "This email does not have user account access.",
            "此邮箱没有用户账号登录权限。",
          ),
          admin: t(
            "This account does not have admin access.",
            "该账号没有管理权限。",
          ),
          email: external
            ? t(
                "Enter a valid non-UF email address.",
                "请使用有效的非佛大邮箱。",
              )
            : t(
                "Check the email address. User signups require @ufl.edu.",
                "请检查邮箱。用户注册仅限 @ufl.edu。",
              ),
          profile: t(
            "Complete all required profile fields.",
            "请填写必填资料。",
          ),
          password: t(
            "Use at least 12 characters with a letter and a number, and confirm your password.",
            "密码至少 12 位，须含字母和数字，并确认两次输入一致。",
          ),
          code: t(
            "The code is incorrect or expired. Check it or start again.",
            "验证码不正确或已过期。请检查或重新开始。",
          ),
          reset: t(
            "This reset link is invalid or expired. Request a new one.",
            "重置链接无效或已过期，请重新申请。",
          ),
          duplicate: t(
            "That account already exists. Sign in or reset your password.",
            "该账号已存在。请登录或重置密码。",
          ),
          limit: t(
            "Too many attempts. Wait a minute and try again.",
            "尝试次数过多，请稍等一分钟再试。",
          ),
          mail: mailFailed(result || {}),
          unavailable: t(
            "Account email is unavailable. Contact the site administrator.",
            "账号邮件服务暂不可用，请联系网站管理员。",
          ),
        };
        alert.textContent = needsUF && currentMode === "login" && [401, 403].includes(response.status)
          ? useUF + t(" If UFCSA approved your other email, check your password.", "如学联已批准您的其他邮箱，请检查密码。")
          : errors[result?.error] ||
          (response.status === 401
            ? t(
                "Incorrect email, username, or password.",
                "邮箱、用户名或密码错误。",
              )
            : t("Request failed. Try again.", "请求失败，请重试。"));
        return;
      }
      if (currentMode === "signup") {
        signup = external ? memberValues(fields) : fields;
        open("verify");
      } else if (currentMode === "verify" && result?.pending) {
        open(
          "login",
          t(
            "Email verified. Your request is with UFCSA. Sign in after approval.",
            "邮箱已验证，申请已提交给 UFCSA。审核通过后即可登录。",
          ),
        );
      } else if (currentMode === "forgot") {
        open(
          "login",
          t(
            "If the account exists, check your email for a reset link.",
            "如果该账号存在，请在邮箱中查收重置链接。",
          ),
        );
        form.querySelector('[role="status"]').insertAdjacentHTML("afterend", findEmail(t));
      } else if (currentMode === "reset") {
        open(
          "login",
          t(
            "Password updated. Sign in with your new password.",
            "密码已更新，请使用新密码登录。",
          ),
        );
      } else if (result?.token) {
        const opened = await signedIn(result);
        if (opened) {
          mode = "login";
          signup = undefined;
        } else if (currentMode === "verify") {
          open(
            "login",
            t(
              "Account created. Sign in again to access your account.",
              "账号已创建，请重新登录打开编辑器。",
            ),
          );
        } else {
          alert.textContent = t(
            "Unable to load content. Try signing in again.",
            "无法加载内容，请重新登录。",
          );
        }
      }
    } catch {
      alert.textContent = t(
        "Cannot reach the account service.",
        "无法连接账号服务。",
      );
    } finally {
      for (const button of buttons) button.disabled = false;
    }
  };
}
