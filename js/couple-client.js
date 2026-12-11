(() => {
    const SUPABASE_URL = "https://gttcyzjomilimqrrnrow.supabase.co";
    const SUPABASE_KEY = "sb_publishable_Xw21vpSBcy-Y5hU5nd10Yw_6vzitsxi";
    const SESSION_KEY = "xiohu-love-couple-session";
    const isNative = window.Capacitor?.isNativePlatform?.() === true;
    let session = null;
    let latestState = null;
    let polling = false;

    const readSession = () => {
        const value = localStorage.getItem(SESSION_KEY);
        if (!value) return null;
        const parsed = JSON.parse(value);
        if (!parsed || typeof parsed.pairToken !== "string" ||
            !["boy", "girl"].includes(parsed.role)) {
            throw new Error("本机配对资料无效，请重新完成配对。");
        }
        return parsed;
    };

    const saveSession = value => {
        localStorage.setItem(SESSION_KEY, JSON.stringify(value));
        session = value;
    };

    const request = async (action, payload = {}, token = session?.pairToken) => {
        const headers = {
            apikey: SUPABASE_KEY,
            "Content-Type": "application/json"
        };
        if (token) headers["x-couple-token"] = token;
        let response;
        try {
            response = await fetch(`${SUPABASE_URL}/functions/v1/couple-sync`, {
                method: "POST",
                headers,
                body: JSON.stringify({ action, ...payload })
            });
        } catch (error) {
            console.error("Could not reach the couple service:", error);
            throw new Error("网络连接失败，请连接网络后重试。");
        }
        let result;
        try {
            result = await response.json();
        } catch (error) {
            console.error("The couple service returned an invalid response:", error);
            throw new Error("服务器暂时无法读取，请稍后重试。");
        }
        if (!response.ok) throw new Error(result.error || "操作失败，请稍后重试。");
        return result;
    };

    const uploadMemoryMedia = async file => {
        let response;
        try {
            response = await fetch(`${SUPABASE_URL}/functions/v1/couple-sync/memory-media`, {
                method: "POST",
                headers: {
                    apikey: SUPABASE_KEY,
                    "x-couple-token": session.pairToken,
                    "x-file-name": encodeURIComponent(file.name),
                    "Content-Type": file.type
                },
                body: file
            });
        } catch (error) {
            console.error("Could not upload couple memory media:", error);
            throw new Error("照片或视频上传失败，请检查网络后重试。");
        }
        let result;
        try {
            result = await response.json();
        } catch (error) {
            console.error("The couple service returned an invalid media response:", error);
            throw new Error("服务器暂时无法读取上传结果，请刷新生活记录后检查。");
        }
        if (!response.ok) throw new Error(result.error || "照片或视频上传失败。");
        return result;
    };

    const showPushNotification = notification => {
        const toast = document.createElement("div");
        toast.className = "push-notification-toast";
        toast.setAttribute("role", "status");
        const title = document.createElement("strong");
        title.textContent = notification.title || "收到一份新的想念 ♡";
        const body = document.createElement("span");
        body.textContent = notification.body || "打开唤醒一下，看看 TA 想对你说什么。";
        toast.append(title, body);
        toast.addEventListener("click", () => navigate("wake.html"), { once: true });
        document.body.appendChild(toast);
        window.setTimeout(() => toast.remove(), 6000);
    };

    const initializePushNotifications = async () => {
        if (!isNative || !window.LovePush) return;
        window.LovePush.onToken = async token => {
            try {
                await request("register-device", { token });
            } catch (error) {
                console.error("Could not register this phone for wake notifications:", error);
            }
        };
        window.LovePush.onNotification = showPushNotification;
        window.LovePush.onNotificationAction = () => navigate("wake.html");
        try {
            await window.LovePush.register();
        } catch (error) {
            console.error("Could not enable wake notifications:", error);
        }
    };

    const setStatus = (element, message) => {
        if (element) element.textContent = message;
    };

    const currentPage = () => window.location.pathname.split("/").pop() || "index.html";
    const navigate = page => {
        if (currentPage() !== page) window.location.replace(`./${page}`);
    };
    const updateDays = () => {
        const targets = [
            document.getElementById("relationshipDays"),
            document.getElementById("dayCount")
        ].filter(Boolean);
        if (!targets.length) return;
        const start = Date.UTC(2026, 0, 7);
        const today = new Date();
        const current = Date.UTC(today.getFullYear(), today.getMonth(), today.getDate());
        const days = Math.max(1, Math.floor((current - start) / 86400000) + 1);
        targets.forEach(target => {
            target.textContent = `${days} 天`;
        });
    };

    const updateChristmasCountdown = () => {
        const daysElement = document.getElementById("christmasDays");
        const label = document.getElementById("christmasLabel");
        const date = document.getElementById("christmasDate");
        if (!daysElement || !label || !date) return;
        const now = new Date();
        const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
        let year = now.getFullYear();
        let target = Date.UTC(year, 11, 25);
        if (today > target) {
            year += 1;
            target = Date.UTC(year, 11, 25);
        }
        const remaining = Math.round((target - today) / 86400000);
        daysElement.textContent = remaining === 0 ? "就是今天 🎄" : `${remaining} 天`;
        label.textContent = remaining === 0 ? "圣诞快乐" : "距离圣诞节还有";
        date.textContent = `${year} 年 12 月 25 日`;
    };

    const getState = async () => {
        latestState = await request("get-state");
        return latestState;
    };

    const routeForState = state => {
        if (currentPage() === "setup.html" || currentPage() === "index.html") {
            navigate("couple-space.html");
        } else if (currentPage() === "confession.html" || currentPage() === "confession-success.html") {
            navigate("couple-space.html");
        }
    };

    const initSetupPage = () => {
        const roleChoices = Array.from(document.querySelectorAll("[data-role-choice]"));
        const status = document.getElementById("setupStatus");
        const form = document.getElementById("connectForm");
        let role = "boy";

        const showRole = selectedRole => {
            role = selectedRole;
            roleChoices.forEach(button => {
                const selected = button.dataset.roleChoice === selectedRole;
                button.classList.toggle("active", selected);
                button.setAttribute("aria-pressed", String(selected));
            });
            setStatus(status, `已选择${selectedRole === "boy" ? "男生" : "女生"}身份；请和对象使用相同的私密口令。`);
        };

        roleChoices.forEach(button => {
            button.addEventListener("click", () => showRole(button.dataset.roleChoice));
        });
        showRole("boy");

        form?.addEventListener("submit", async event => {
            event.preventDefault();
            const submit = form.querySelector("button[type=submit]");
            const name = document.getElementById("memberName").value.trim();
            const phrase = document.getElementById("pairingPhrase").value.normalize("NFKC").trim();
            submit.disabled = true;
            setStatus(status, "正在连接你们的圣诞小宇宙…");
            try {
                const result = await request("connect-couple", { role, name, phrase }, null);
                saveSession({
                    pairId: result.pairId,
                    pairToken: result.pairToken,
                    displayName: name,
                    role: result.role
                });
                void initializePushNotifications();
                navigate("couple-space.html");
            } catch (error) {
                console.error("Could not connect this couple device:", error);
                setStatus(status, error.message);
            } finally {
                submit.disabled = false;
            }
        });
    };

    const initHomePage = async () => {
        const role = document.getElementById("memberRole");
        const welcome = document.getElementById("memberWelcome");
        const connection = document.getElementById("connectionStatus");
        role.textContent = session.role === "boy" ? "男生账号" : "女生账号";
        welcome.textContent = `圣诞快乐，${session.displayName || "小可爱"} 🎄`;
        updateDays();
        updateChristmasCountdown();
        window.setInterval(updateDays, 60000);
        window.setInterval(updateChristmasCountdown, 60000);

        const state = await getState();
        const updateConnection = couple => {
            if (couple.pairedAt) {
                const partnerName = session.role === "boy" ? couple.girlName : couple.boyName;
                connection.textContent = `已和${partnerName || "对象"}连接成功 🎄`;
                return true;
            }
            connection.textContent = `已选${session.role === "boy" ? "男生" : "女生"}身份，等待对象选择另一身份并输入相同口令。`;
            return false;
        };
        if (!updateConnection(state.couple)) {
            const pairingPoll = window.setInterval(async () => {
                try {
                    if (updateConnection((await getState()).couple)) {
                        window.clearInterval(pairingPoll);
                    }
                } catch (error) {
                    console.error("Could not refresh couple connection status:", error);
                }
            }, 10000);
        }

        const gameLink = document.getElementById("gamesLink");
        if (gameLink) gameLink.setAttribute("aria-label", "小游戏，正在准备中");
    };

    const initConfessionPage = async () => {
        const state = await getState();
        const { couple } = state;
        if (session.role !== "girl") {
            navigate("couple-space.html");
            return;
        }
        if (couple.confessionStatus === "accepted") {
            navigate("confession-success.html");
            return;
        }
        document.getElementById("confessionHeading").textContent =
            `${couple.boyName} 有一段心里话，想认真告诉你。`;
        document.getElementById("confessionCopy").textContent = couple.confession;
        document.getElementById("confessionQuestion").textContent =
            `${couple.boyName} 想和你一起开启专属的小小宇宙，你愿意吗？`;
        const answer = document.getElementById("yesButton");
        answer.href = "#";
        const noButton = document.getElementById("noButton");
        const plea = document.getElementById("pleaMessage");
        const noMessages = [
            "没关系，我可以再认真问一次嘛 ♡",
            "你看，我的心意也跟着变大了！",
            "再给我一次机会，好不好呀？",
            "我会一直喜欢你，也会一直等你 ♥",
            "按钮都快装不下我的喜欢啦！"
        ];
        let noCount = 0;
        noButton?.addEventListener("click", () => {
            noCount += 1;
            answer.style.setProperty("--yes-scale", Math.min(1 + noCount * 0.16, 2.2));
            setStatus(plea, noMessages[Math.min(noCount - 1, noMessages.length - 1)]);
        });
        answer.addEventListener("click", async event => {
            event.preventDefault();
            answer.setAttribute("aria-disabled", "true");
            try {
                await request("accept-confession");
                navigate("confession-success.html");
            } catch (error) {
                console.error("Could not accept the confession:", error);
                const message = document.getElementById("pleaMessage");
                setStatus(message, error.message);
                answer.removeAttribute("aria-disabled");
            }
        });
    };

    const formatTimestamp = value => new Intl.DateTimeFormat("zh-CN", {
        year: "numeric",
        month: "long",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit"
    }).format(new Date(value));

    const initWakePage = async () => {
        const form = document.getElementById("wakeForm");
        const text = document.getElementById("wakeText");
        const status = document.getElementById("wakeStatus");
        const list = document.getElementById("wakeList");
        const submit = document.getElementById("sendWake");

        const renderMessages = messages => {
            list.replaceChildren();
            if (!messages.length) {
                const empty = document.createElement("p");
                empty.className = "wake-empty";
                empty.textContent = "还没有收到想念。送出第一条，给对方一个小小惊喜 ♡";
                list.appendChild(empty);
                return;
            }

            messages.forEach(message => {
                const card = document.createElement("article");
                card.className = "wake-message-card";
                const header = document.createElement("div");
                header.className = "wake-message-header";
                const sender = document.createElement("strong");
                sender.textContent = message.sender_role === session.role
                    ? "你送出的想念"
                    : "来自 TA 的想念";
                const time = document.createElement("time");
                time.dateTime = message.created_at;
                time.textContent = formatTimestamp(message.created_at);
                header.append(sender, time);

                const content = document.createElement("p");
                content.textContent = message.body;
                card.append(header, content);
                if (message.sender_role === session.role) {
                    const remove = document.createElement("button");
                    remove.className = "remove-memory";
                    remove.type = "button";
                    remove.textContent = "删除";
                    remove.setAttribute("aria-label", "删除这条已发送的想念");
                    remove.addEventListener("click", async () => {
                        if (!window.confirm("确定删除这条已发送的想念吗？")) return;
                        remove.disabled = true;
                        try {
                            await request("delete-wake", { messageId: message.id });
                            await refresh();
                        } catch (error) {
                            console.error("Could not delete the wake message:", error);
                            remove.disabled = false;
                            setStatus(status, error.message);
                        }
                    });
                    header.appendChild(remove);
                }
                if (message.sender_role !== session.role) {
                    const actions = document.createElement("div");
                    actions.className = "wake-message-actions";
                    if (message.received_at) {
                        const received = document.createElement("span");
                        received.className = "wake-received";
                        received.textContent = "收到啦！♡";
                        actions.appendChild(received);
                    } else {
                        const received = document.createElement("button");
                        received.className = "received-button";
                        received.type = "button";
                        received.textContent = "收到啦！♡";
                        received.addEventListener("click", async () => {
                            received.disabled = true;
                            try {
                                await request("ack-wake", { messageId: message.id });
                                await refresh();
                                setStatus(status, "已经告诉对方你收到这份想念啦 ♡");
                            } catch (error) {
                                console.error("Could not acknowledge the wake message:", error);
                                received.disabled = false;
                                setStatus(status, error.message);
                            }
                        });
                        actions.appendChild(received);
                    }
                    card.appendChild(actions);
                }
                list.appendChild(card);
            });
        };

        const refresh = async () => {
            if (polling || document.hidden) return;
            polling = true;
            try {
                const state = await getState();
                renderMessages(state.messages || []);
            } finally {
                polling = false;
            }
        };

        form.addEventListener("submit", async event => {
            event.preventDefault();
            const message = text.value.trim();
            if (!message) {
                setStatus(status, "先写下一句想说的话，再送出这份想念吧。");
                return;
            }
            submit.disabled = true;
            setStatus(status, "正在把这份想念送给 TA…");
            try {
                const result = await request("send-wake", { message });
                form.reset();
                await refresh();
                setStatus(status, result.pushSent
                    ? "想念和手机通知都送出啦 ♡"
                    : "想念已经保存；暂时没有发送手机通知，请确认 Firebase 已配置且对方允许通知。");
            } catch (error) {
                console.error("Could not send the wake message:", error);
                setStatus(status, error.message);
            } finally {
                submit.disabled = false;
            }
        });

        await refresh();
        window.setInterval(refresh, 20000);
        document.addEventListener("visibilitychange", refresh);
    };

    const initNativeApp = async () => {
        document.body.dataset.coupleApp = "true";
        document.getElementById("installAppButton")?.setAttribute("hidden", "");
        if (!isNative) return;
        try {
            session = readSession();
        } catch (error) {
            console.error("Could not read the saved couple profile:", error);
            localStorage.removeItem(SESSION_KEY);
            session = null;
        }
        if (session) void initializePushNotifications();

        const page = currentPage();
        if (!session) {
            if (page !== "setup.html" && page !== "index.html") navigate("setup.html");
            else initSetupPage();
            return;
        }
        if (page === "setup.html" || page === "index.html") {
            try {
                routeForState(await getState());
            } catch (error) {
                console.error("Could not restore the couple connection:", error);
                initSetupPage();
                setStatus(document.getElementById("setupStatus"), error.message);
            }
            return;
        }

        try {
            const state = await getState();
            routeForState(state);
            if (page === "couple-space.html") await initHomePage();
            if (page === "wake.html") await initWakePage();
            if (page === "memories.html") {
                setStatus(document.getElementById("memoryStatus"), "正在加载你们共同的生活记录…");
            }
        } catch (error) {
            console.error("Could not load couple app data:", error);
            const message = document.getElementById("wakeStatus") ||
                document.getElementById("setupStatus") ||
                document.getElementById("confessionStatus") ||
                document.getElementById("memberWelcome");
            setStatus(message, error.message);
        }
    };

    window.LoveCouple = {
        get isNative() {
            return isNative;
        },
        init: initNativeApp,
        listMemories: async () => (await request("list-memories")).memories,
        uploadMemoryMedia,
        createMemory: payload => request("create-memory", payload),
        deleteMemory: memoryId => request("delete-memory", { memoryId }),
        deleteMemoryMedia: paths => request("delete-memory-media", { paths })
    };
})();
