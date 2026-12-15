import { Router } from 'express';
import { store } from '../services/store.ts';
import { isValidEmail, sanitizePlainText } from '../utils/security.ts';

export const newsletterRouter = Router();

newsletterRouter.post('/', async (req, res, next) => {
  try {
    const email = sanitizePlainText(req.body?.email, 254).toLowerCase();
    if (!isValidEmail(email)) {
      res.status(400).json({ error: 'Please enter a valid email address.' });
      return;
    }

    const { record, alreadySubscribed } = await store.subscribeNewsletter(email);
    res.status(alreadySubscribed ? 200 : 201).json({
      subscription: record,
      alreadySubscribed,
      message: alreadySubscribed
        ? 'You are already subscribed to the Blogify editorial digest.'
        : 'Subscribed successfully. Welcome to the Blogify editorial digest.',
    });
  } catch (err) {
    next(err);
  }
});
