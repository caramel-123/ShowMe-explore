package com.showme.phone

/* Everything else people do in Gmail. The names follow Google's own help pages. */
private val g = Book(App.GMAIL, "gmail email mail")
private val mail = c("Tap the <b>email</b>.", "Dark letters mean you have not read it yet.")
private val compose = t("Compose", hint = "Look at the bottom right.", at = "fab")
private val lines = t("Tap the <b>three lines</b> at the top left.", at = "back")
private val dots = t("Tap the <b>three dots</b> at the very top right.", at = "top1")
private val account = arrayOf(lines, t("Settings", hint = "Swipe all the way up."), c("Tap your <b>email address</b>.", ""))
private val holdMail = Step(Kind.AREA, "<b>Press and hold</b> the email.", hint = "It gets a check mark.", at = "first", until = listOf("1"))

val MORE_GMAIL = listOf(
    g(Group.READ, "gm-star", "Mark an important email", "star", "star favorite important", mail, t("Tap the <b>star</b> next to the name.", hint = "Tap it again to take it off.", at = "right:inbox", wait = true)),
    g(Group.READ, "gm-stars", "See my marked emails", "star", "starred important", lines, t("Starred"), c("Tap an <b>email</b>.")),
    g(Group.READ, "gm-unread", "Mark an email as unread", "mail", "later again remind", mail, t("Tap the <b>envelope</b> at the top.", "mark as unread", hint = "It is next to the trash can.", at = "top2")),
    g(Group.READ, "gm-spam", "Look for a lost email", "search", "spam missing not arrive nawala", lines, t("Spam", hint = DOWN), c("Tap the <b>email</b>, if it is here."), t("Tap <b>Report not spam</b>.", "report not spam", "not spam", "looks safe", hint = "Then it goes back to your inbox.")),
    g(Group.READ, "gm-allmail", "See all my emails", "box", "all mail archive old", lines, t("All mail", hint = DOWN)),
    g(Group.READ, "gm-translate", "Read an email in my language", "globe", "translate english tagalog", mail, dots, t("Translate", hint = DOWN), c("Choose the <b>language</b>, if it asks.", "")),
    g(Group.READ, "gm-print", "Print an email", "words", "printer paper", mail, dots, t("Print", "print all", hint = DOWN), c("Choose your <b>printer</b>. Then tap the round button.", "")),
    g(Group.READ, "gm-drive", "Save a file to Google Drive", "down", "drive attachment keep", mail, t("Tap the small <b>Drive picture</b> on the file.", "add to drive", "save to drive", hint = "Swipe up to the end of the email.")),

    g(Group.WRITE, "gm-all", "Answer everyone", "family", "reply all group", mail, t("Tap <b>Reply all</b> at the bottom.", "reply all", hint = "Swipe up to the end of the email."), w("Type your <b>answer</b>.", "compose email", at = "mid"), t("Tap the <b>arrow</b> at the top right.", hint = "Everyone gets it.", at = "top2")),
    g(Group.WRITE, "gm-file", "Send a file by email", "clip", "attach pdf document", compose, w("Next to <b>To</b>, type the <b>email address</b>.", "to"), t("Tap the <b>paper clip</b> at the top right.", at = "top3"), t("Attach file", "files", "attach"), c("Tap the <b>file</b>."), t("Tap the <b>arrow</b> to send it.", at = "top2")),
    g(Group.WRITE, "gm-cc", "Send one email to more people", "add", "cc bcc copy several", compose, w("Type the first <b>email address</b>. Then type the next one.", "to"), t("Tap the <b>small arrow</b> next to To for Cc.", hint = "People under Cc get a copy.", at = "right:to", wait = true), w("Tap <b>Subject</b> and type your email.", "subject"), t("Tap the <b>arrow</b> to send it.", at = "top2")),
    g(Group.WRITE, "gm-later", "Send an email later", "clock", "schedule time tomorrow", compose, w("Type the <b>address</b> and your email.", "to"), dots, t("Schedule send"), c("Choose the <b>time</b>.", "")),
    g(Group.WRITE, "gm-draft", "Finish an email I started", "pen", "draft unfinished saved", lines, t("Drafts", hint = DOWN), c("Tap the <b>email</b>."), t("Tap the <b>pencil</b> to go on.", hint = "Look at the bottom or the top.", at = "fab")),
    g(Group.WRITE, "gm-takeback", "Take back an email I sent", "reply", "undo send mistake bawi", t("Right after sending, tap <b>Undo</b> at the bottom.", "undo", hint = "Be quick. It is there for only a few seconds.")),
    g(Group.WRITE, "gm-secret", "Send a private email", "lock", "confidential mode secret expire", compose, dots, t("Confidential mode", hint = DOWN), c("Choose <b>how long</b> they can read it.", "", "", "save"), t("Save", "done")),
    g(Group.WRITE, "gm-sent", "See emails I sent", "send", "sent folder", lines, t("Sent", hint = DOWN), c("Tap an <b>email</b>.")),

    g(Group.TIDY, "gm-archive", "Put an email away", "box", "archive hide keep", mail, t("Tap the <b>box with an arrow</b> at the top.", "archive", hint = "Find it again under All mail.", at = "top4")),
    g(Group.TIDY, "gm-many", "Delete many emails", "trash", "clean select all burahin", holdMail, Step(Kind.AREA, "Tap the <b>round pictures</b> of the others.", hint = "Each one gets a check mark.", at = "avatars", many = true), t("Tap the <b>trash can</b> at the top.", hint = "Then tap OK, if it asks.", at = "top3")),
    g(Group.TIDY, "gm-empty", "Empty the trash", "trash", "space delete forever bin", lines, t("Tap <b>Trash</b>.", "trash", "bin", hint = DOWN), t("Empty trash now", "empty bin now", "empty trash", "empty bin"), t("Tap <b>Empty</b> to be sure.", "empty", "delete", "ok", hint = "You can't get them back.")),
    g(Group.TIDY, "gm-snooze", "Show an email again later", "clock", "snooze remind", mail, dots, t("Snooze"), c("Choose <b>when</b>.", "")),
    g(Group.TIDY, "gm-label", "Put emails in a folder", "box", "label folder sort", mail, dots, t("Change labels", "label", "labels", "move to"), c("Tap the <b>folder</b>.", "You make new ones in Settings.", "first", "ok"), t("Tap <b>OK</b> or the check.", "ok", "done", at = "top1")),
    g(Group.TIDY, "gm-unsub", "Stop emails from a shop", "block", "unsubscribe ads promotion", mail, t("Tap <b>Unsubscribe</b> at the top.", "unsubscribe", hint = "It is next to the sender's name."), t("Tap <b>Unsubscribe</b> to be sure.", "unsubscribe", "ok")),
    g(Group.TIDY, "gm-block", "Block someone", "block", "stop stranger", mail, t("Tap the <b>three dots</b> next to the sender's name.", hint = "Not the ones at the very top.", at = "vdots"), t("Tap <b>Block</b> and the name.", "block*", hint = DOWN)),
    g(Group.TIDY, "gm-junk", "Report a bad email", "flag", "spam scam fake phishing", mail, dots, t("Report spam", hint = DOWN), t("Tap <b>Report spam</b> again, if it asks.", "report spam", "report spam and unsubscribe", "ok")),
    g(Group.TIDY, "gm-mute", "Make an email chat quiet", "mute", "mute conversation noise", mail, dots, t("Mute", hint = DOWN)),

    g(Group.GM_ME, "gm-add", "Add another email account", "add", "account second login", t("Tap your <b>round picture</b> at the top right.", at = "top1"), t("Add another account", hint = DOWN), t("Tap <b>Google</b>.", "google", "yahoo", "outlook, hotmail, and live"), c("Sign in, and follow what it asks.", "")),
    g(Group.GM_ME, "gm-switch", "Go to my other account", "user", "switch account change", t("Tap your <b>round picture</b> at the top right.", at = "top1"), c("Tap the other <b>account</b>.", "", "mid")),
    g(Group.GM_ME, "gm-away", "Answer by itself when I'm away", "smile", "vacation responder holiday out of office", *account, t("Tap <b>Vacation responder</b>.", "vacation responder", "out of office autoreply", hint = DOWN), t("Turn it <b>on</b> and type your message. Then tap <b>Done</b>.", "done", "save", wait = true)),
    g(Group.GM_ME, "gm-sign", "Put my name under every email", "pen", "signature name", *account, t("Mobile signature", "signature", hint = DOWN), w("Type your <b>name</b>.", "signature", at = "mid"), t("Finish. Then tap <b>OK</b>.", "ok", "save", "done")),
    g(Group.GM_ME, "gm-sound", "Choose when Gmail makes a sound", "bell", "notifications alerts off", *account, t("Tap <b>Email notifications</b>.", "email notifications", "notifications", "inbox notifications", hint = DOWN), c("Choose <b>All</b>, <b>High priority only</b> or <b>None</b>.", "")),
    g(Group.GM_ME, "gm-dark", "Make Gmail dark", "moon", "dark theme night", lines, t("Settings", hint = "Swipe all the way up."), t("General settings"), t("Theme"), t("Dark", wait = true)),
    g(Group.GM_ME, "gm-photo-me", "Change my picture", "camera", "profile photo avatar", t("Tap your <b>round picture</b> at the top right.", at = "top1"), t("Tap the <b>camera</b> on your picture.", "manage your google account", at = "mid"), t("Tap <b>Change</b> or <b>Add</b>.", "change", "add profile picture", "change profile picture", "set profile photo"), c("Tap the <b>photo</b>.", "", "mid"), t("Tap <b>Save as profile picture</b>.", "save as profile picture", "save", "done", "next")),
)
