// SPDX-License-Identifier: MPL-2.0
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {chromium} from 'playwright';

export const origin = 'http://127.0.0.1:8836/';
const docs = new URL('../docs/',import.meta.url);

// Use an isolated HTTP origin for localStorage without starting a server in CI.
export async function withCourse(width, test) {
    const browser = await chromium.launch({headless:true, executablePath:process.env.CHROMIUM_PATH});
    try {
        const page = await browser.newPage({viewport:{width,height:850}, colorScheme:width===390?'dark':'light'});
        page.setDefaultTimeout(6000);
        const errors = [];
        page.on('pageerror',e => errors.push(e.message));
        await page.context().route('**/*',route => {
            const url = new URL(route.request().url());
            const file = new URL(url.pathname.slice(1),docs);
            if (url.origin+'/' !== origin || !file.href.startsWith(docs.href)) return route.abort();
            return route.fulfill({path:fileURLToPath(file)});
        });
        await test(page);
        assert.deepEqual(errors,[]);
    } finally {
        await browser.close();
    }
}
