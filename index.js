'use strict';
const { onCall } = require('firebase-functions/v2/https');
const { defineSecret } = require('firebase-functions/params');
const admin = require('firebase-admin');
const AnthropicPkg = require('@anthropic-ai/sdk');
const Anthropic = AnthropicPkg.default || AnthropicPkg;
const { answerDoubt } = require('./lib');

admin.initializeApp();

const ANTHROPIC_API_KEY = defineSecret('ANTHROPIC_API_KEY');
const MODEL = process.env.MENTOR_MODEL || 'claude-haiku-5-5';        // change here if you want a different Claude model
const DAILY_LIMIT = Number(process.env.DOUBT_DAILY_LIMIT) || 40;      // doubts per student per day

// Called by index.html: hhFunctions.httpsCallable('askDoubt')({ messages, day })
exports.askDoubt = onCall(
  { region: 'asia-south1', secrets: [ANTHROPIC_API_KEY], timeoutSeconds: 60, memory: '256MiB', maxInstances: 5 },
  (request) => answerDoubt(request, {
    db: admin.firestore(),
    client: new Anthropic({ apiKey: ANTHROPIC_API_KEY.value() }),
    FieldValue: admin.firestore.FieldValue,
    model: MODEL,
    dailyLimit: DAILY_LIMIT
  })
);
