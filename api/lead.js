'use strict';

module.exports = async function handler(req, res) {
  res.setHeader('Content-Type', 'application/json; charset=utf-8');

  if (req.method === 'OPTIONS') {
    return res.status(200).json({ ok: true });
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ ok: false, error: 'Method Not Allowed' });
  }

  try {
    let body = req.body;
    if (typeof body === 'string') {
      try {
        body = JSON.parse(body);
      } catch (_) {
        body = Object.fromEntries(new URLSearchParams(body));
      }
    }
    body = body || {};

    // Honeypot anti-spam trap
    if (body.company && String(body.company).trim() !== '') {
      return res.status(200).json({ ok: true, message: 'OK' });
    }

    const name = String(body.Name || body.name || '').trim() || 'Гость';
    const phone = String(body.Phone || body.phone || '').trim();
    const digits = phone.replace(/\D/g, '');
    if (digits.length < 10) {
      return res.status(400).json({ ok: false, error: 'Укажите корректный номер телефона.' });
    }

    if (!body.Consent && body.Consent !== 'on' && body.Consent !== 'true') {
      return res.status(400).json({ ok: false, error: 'Необходимо согласие на обработку персональных данных (152-ФЗ).' });
    }

    const service = String(body.Service || body.service || 'Обучение I ступени Сёдэн (от 10 000 ₽)').trim();
    const time = String(body.Time || body.time || 'Не указано').trim();
    const source = String(body.Source || body.source || 'Сайт reiki-rostov.ru').trim();
    const pageUrl = String(body.PageUrl || req.headers.referer || 'https://reiki-rostov.ru/').trim();

    const accessKey = (process.env.WEB3FORMS_KEY || process.env.WEB3FORMS_ACCESS_KEY || '').trim();
    if (!accessKey) {
      return res.status(500).json({
        ok: false,
        error: 'Серверная переменная WEB3FORMS_KEY ещё не добавлена в настройках Vercel.'
      });
    }

    const mskTime = new Date().toLocaleString('ru-RU', {
      timeZone: 'Europe/Moscow',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit'
    }) + ' МСК';

    const payload = {
      access_key: accessKey,
      subject: `Новая заявка с reiki-rostov.ru — ${service}`,
      from_name: 'Школа Рэйки · reiki-rostov.ru',
      'Имя': name,
      'Телефон': phone,
      'Ступень / программа': service,
      'Удобное время для связи': time,
      'Источник на сайте': source,
      'Страница': pageUrl,
      'Согласие 152-ФЗ': 'Подтверждено пользователем (чекбокс)',
      'Дата и время': mskTime
    };

    const wfRes = await fetch('https://api.web3forms.com/submit', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
        'User-Agent': 'reiki-rostov-vercel/1.0'
      },
      body: JSON.stringify(payload)
    });

    const wfData = await wfRes.json().catch(() => ({}));
    if (!wfRes.ok || !wfData.success) {
      return res.status(502).json({
        ok: false,
        error: wfData.message || `Ошибка шлюза отправки (HTTP ${wfRes.status})`
      });
    }

    return res.status(200).json({ ok: true, message: 'Заявка отправлена' });
  } catch (err) {
    return res.status(500).json({
      ok: false,
      error: 'Внутренняя ошибка сервера при отправке заявки.'
    });
  }
};
