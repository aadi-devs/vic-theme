import React, { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

/* Vic Theme – big page heading above every client page (the dashboard and console draw their own). */

const PAGES: Array<[RegExp, string, string]> = [
    [/^\/server\/[^/]+\/files\/(edit|new)/, 'Editor', 'Edit files right in your browser.'],
    [/^\/server\/[^/]+\/files/, 'Files', 'Everything inside /home/container.'],
    [/^\/server\/[^/]+\/databases/, 'Databases', 'MySQL databases for this server.'],
    [/^\/server\/[^/]+\/schedules\/\d+/, 'Schedule', 'Tasks run in order, each after its delay.'],
    [/^\/server\/[^/]+\/schedules/, 'Schedules', 'Automate commands, power actions and backups.'],
    [/^\/server\/[^/]+\/users/, 'Users', 'Give friends or staff access to this server only.'],
    [/^\/server\/[^/]+\/backups/, 'Backups', 'Locked backups are never deleted automatically.'],
    [/^\/server\/[^/]+\/network/, 'Network', 'Ports this server can use.'],
    [/^\/server\/[^/]+\/startup/, 'Startup', 'How the server boots, and the settings the egg exposes.'],
    [/^\/server\/[^/]+\/settings/, 'Settings', 'SFTP access, server name and reinstall.'],
    [/^\/server\/[^/]+\/activity/, 'Activity', 'Everything done on this server, by everyone with access.'],
    [/^\/account\/api/, 'API credentials', 'Keys for scripts and bots that act on your account.'],
    [/^\/account\/ssh/, 'SSH keys', 'Public keys you can use to sign in to SFTP without a password.'],
    [/^\/account\/activity/, 'Account activity', 'Everything done on or with your account.'],
    [/^\/account\/?$/, 'Account', 'Email, password and two-step verification.'],
];

export default () => {
    const { pathname } = useLocation();
    useEffect(() => {
        // Tag buttons by meaning so the theme can colour them like the prototype (cream / coral / glass).
        const tag = () =>
            document.querySelectorAll<HTMLButtonElement>('#app button, #app a[class*="style-module"], [role="dialog"] button, [role="menu"] button, [class*="Modal__ModalContainer"] button').forEach((b) => {
                const t = (b.textContent || '').trim();
                if (b.closest('[class*="vic-"]') || t.length > 22 || b.childElementCount > 3 || b.closest('[class*="FileObjectRow"],[class*="Row"]')) return;
                const k = /^(delete|remove|disable|reinstall|revoke|stop|kill|reset|cancel backup)/i.test(t) ? 'd' : /^(restart|cancel|close|back|launch|download|restore|lock|unlock|make primary|copy)/i.test(t) ? 's' : /^(start)/i.test(t) ? 'g' : t ? 'p' : '';
                if (k && b.dataset.vic !== k) b.dataset.vic = k;
            });
        tag();
        const mo = new MutationObserver(tag);
        mo.observe(document.body, { childList: true, subtree: true });
        return () => mo.disconnect();
    }, []);
    const page = PAGES.find(([re]) => re.test(pathname));
    if (!page) return null;
    return (
        <div className={'vic-ph'}>
            <h1>{page[1]}</h1>
            <p>{page[2]}</p>
        </div>
    );
};
