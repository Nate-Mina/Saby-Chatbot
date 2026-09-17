import { TranscriptEntry } from '../hooks/useLiveAPI';
import { geminiSabrinaService } from './geminiSabrinaService';

export type EmotionalStage =
  | 'Stage 1: Guarded Perimeter'
  | 'Stage 2: Cautious Thawing'
  | 'Stage 3: Guarded Reciprocity'
  | 'Stage 4: Deep Anchorage'
  | 'Boundary Testing'
  | 'Trauma Recovery & Repair';

export interface EmotionalMilestone {
  id: string;
  timestamp: string;
  turnNumber: number;
  stage: EmotionalStage;
  trustLevel: number;
  trustDelta: number; // e.g., +7, -22, +15
  mood: 'Wary' | 'Guarded' | 'Hyper-vigilant' | 'Calm';
  title: string;
  catalyst: string;
  sabrinasPerspective: string; // Sabrina's first-person inner reflection
  observedBehavior: string; // Somatic/non-verbal cues
  keyQuote: string;
  evolutionNote: string; // Psychological assessment of this shift
}

export const STORAGE_KEY_EMOTIONAL_JOURNAL = 'sabrina_emotional_progress_journal';

/**
 * Baseline initial perspective when a user first meets Sabrina.
 */
export const INITIAL_BASELINE_MILESTONE: EmotionalMilestone = {
  id: 'baseline-arrival',
  timestamp: 'Initial Interaction',
  turnNumber: 0,
  stage: 'Stage 1: Guarded Perimeter',
  trustLevel: 40,
  trustDelta: 0,
  mood: 'Wary',
  title: 'Arrival & Defensive Perimeter Established',
  catalyst: 'Session initiated with Nate; perimeter scans active.',
  sabrinasPerspective:
    "I'm keeping both eyes on the exit. He says his name is Nate and wants to collaborate, but in my experience, people only offer kindness when they're calculating their return on investment. I'll keep my oversized sweater over my knuckles, stay strictly behind my forensic facts, and see how long it takes for his mask to slip.",
  observedBehavior:
    'Shoulders tense and raised; eyes repeatedly darting toward doors/corners; minimal physical engagement; speaking in guarded, clipped sentences.',
  keyQuote: '"Don\'t try to butter me up. What angle are you working? Let\'s just stick to the case file."',
  evolutionNote:
    'Baseline hyper-vigilance typical of chronic post-traumatic conditioning. Any initial warmth is reflexively coded as a threat or potential trap.'
};

/**
 * Loads the stored emotional progress milestones from localStorage.
 */
export function loadEmotionalMilestones(): EmotionalMilestone[] {
  try {
    const saved = localStorage.getItem(STORAGE_KEY_EMOTIONAL_JOURNAL);
    if (!saved) {
      // Return baseline milestone if nothing exists yet
      return [INITIAL_BASELINE_MILESTONE];
    }
    const parsed = JSON.parse(saved);
    if (Array.isArray(parsed) && parsed.length > 0) {
      return parsed;
    }
    return [INITIAL_BASELINE_MILESTONE];
  } catch (error) {
    console.warn('Failed to parse emotional milestones from localStorage:', error);
    return [INITIAL_BASELINE_MILESTONE];
  }
}

/**
 * Persists emotional progress milestones to localStorage.
 */
export function saveEmotionalMilestones(milestones: EmotionalMilestone[]): void {
  try {
    localStorage.setItem(STORAGE_KEY_EMOTIONAL_JOURNAL, JSON.stringify(milestones));
  } catch (error) {
    console.warn('Failed to save emotional milestones to localStorage:', error);
  }
}

/**
 * Adds a new milestone to the stored list, avoiding duplicate turns or timestamps.
 */
export function addEmotionalMilestone(milestone: EmotionalMilestone): EmotionalMilestone[] {
  const current = loadEmotionalMilestones();
  // Prevent immediate duplicate entries
  const isDuplicate = current.some(
    m => m.id === milestone.id || (m.turnNumber === milestone.turnNumber && m.title === milestone.title)
  );

  if (isDuplicate) {
    return current;
  }

  const updated = [milestone, ...current].slice(0, 100); // Keep last 100 moments
  saveEmotionalMilestones(updated);
  return updated;
}

/**
 * Clears the stored emotional journal and resets to baseline.
 */
export function resetEmotionalJournal(): EmotionalMilestone[] {
  const baseline = [{
    ...INITIAL_BASELINE_MILESTONE,
    id: `baseline-${Date.now()}`,
    timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
  }];
  saveEmotionalMilestones(baseline);
  return baseline;
}

/**
 * Formats all milestones into an exported Markdown document.
 */
export function exportMilestonesAsMarkdown(milestones: EmotionalMilestone[]): string {
  let md = `# Sabrina Olin: Psychological Evolution & Emotional Journey\n`;
  md += `*Generated from Guarded Echoes on ${new Date().toLocaleDateString()} at ${new Date().toLocaleTimeString()}*\n\n`;
  md += `> **Subject:** Sabrina Olin (b. Oct 12, 1999, Rochester, NY)\n`;
  md += `> **Counterpart:** Nate\n`;
  md += `> **Current Trust Trajectory:** ${milestones[0]?.trustLevel ?? 40}% (${milestones[0]?.stage ?? 'Guarded'})\n\n`;
  md += `---\n\n`;

  milestones.forEach((m, idx) => {
    md += `### ${milestones.length - idx}. ${m.title}\n`;
    md += `- **Timestamp:** ${m.timestamp} (Turn #${m.turnNumber})\n`;
    md += `- **Emotional Stage:** ${m.stage}\n`;
    md += `- **Trust Meter:** ${m.trustLevel}% (${m.trustDelta >= 0 ? `+${m.trustDelta}` : m.trustDelta}%)\n`;
    md += `- **Mood State:** ${m.mood}\n`;
    md += `- **Catalyst:** ${m.catalyst}\n\n`;
    md += `> **Sabrina's Evolving Perspective:**\n`;
    md += `> *"${m.sabrinasPerspective}"*\n\n`;
    md += `- **Observed Somatics / Behavior:** ${m.observedBehavior}\n`;
    if (m.keyQuote) {
      md += `- **Key Exchange Quote:** ${m.keyQuote}\n`;
    }
    md += `- **Psychological Evolution:** ${m.evolutionNote}\n\n`;
    md += `---\n\n`;
  });

  return md;
}

/**
 * Derives the appropriate emotional stage based on trust level and context.
 */
export function getStageFromTrust(trust: number, isRepair = false): EmotionalStage {
  if (isRepair) return 'Trauma Recovery & Repair';
  if (trust >= 85) return 'Stage 4: Deep Anchorage';
  if (trust >= 65) return 'Stage 3: Guarded Reciprocity';
  if (trust >= 36) return 'Stage 2: Cautious Thawing';
  return 'Stage 1: Guarded Perimeter';
}

/**
 * Analyzes the recent conversation turns and synthesizes an emotional progress milestone.
 * Uses Gemini API if available, with an intelligent heuristic fallback.
 */
export async function synthesizeEmotionalProgress(
  recentTurns: TranscriptEntry[],
  currentTrust: number,
  previousTrust: number,
  mood: 'Wary' | 'Guarded' | 'Hyper-vigilant' | 'Calm',
  turnCount: number
): Promise<EmotionalMilestone | null> {
  if (recentTurns.length === 0) return null;

  const trustDelta = currentTrust - previousTrust;
  const userMessages = recentTurns.filter(t => t.role === 'user');
  const modelMessages = recentTurns.filter(t => t.role === 'model');

  const latestUserText = userMessages[userMessages.length - 1]?.text || '';
  const latestModelText = modelMessages[modelMessages.length - 1]?.text || '';
  const combinedUserText = userMessages.map(m => m.text).join(' ').toLowerCase();
  const combinedModelText = modelMessages.map(m => m.text).join(' ').toLowerCase();

  // Try calling Gemini API for high-level qualitative synthesis
  try {
    const client = geminiSabrinaService.getClient();
    const prompt = `You are an expert psychological evaluator and literary psychologist tracking the character Sabrina Olin (The Guarded Survivor from Rochester, NY).
Review this recent interaction exchange between Nate and Sabrina:

[CONVERSATION EXCERPT]
User (Nate): "${latestUserText}"
Sabrina: "${latestModelText}"

[METRICS]
Current Trust: ${currentTrust}% (Shift: ${trustDelta > 0 ? `+${trustDelta}` : trustDelta}%)
Current Mood: ${mood}
Current Turn: ${turnCount}

Synthesize a key moment of Sabrina's evolving emotional perspective. Return ONLY a valid JSON object matching this schema without markdown codeblocks or quotes:
{
  "title": "Short evocative title (3-6 words)",
  "stage": "Stage 1: Guarded Perimeter" | "Stage 2: Cautious Thawing" | "Stage 3: Guarded Reciprocity" | "Stage 4: Deep Anchorage" | "Boundary Testing" | "Trauma Recovery & Repair",
  "catalyst": "Concise summary of what Nate did or said that caused the shift",
  "sabrinasPerspective": "Sabrina's intimate first-person internal monologue (2-3 sentences) on how her view of Nate changed. Show her internal vulnerability beneath her cynical armor.",
  "observedBehavior": "Physical/non-verbal mannerisms (somatic cues, breathing, gaze, posture)",
  "keyQuote": "Most impactful quote from the exchange",
  "evolutionNote": "Clinical observation of how her defensive perimeter shifted"
}`;

    const response = await client.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
      config: {
        temperature: 0.7,
        responseMimeType: 'application/json'
      }
    });

    const responseText = response.text?.trim();
    if (responseText) {
      const cleanJson = responseText.replace(/```json/g, '').replace(/```/g, '').trim();
      const parsed = JSON.parse(cleanJson);

      return {
        id: `milestone-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        turnNumber: turnCount,
        stage: parsed.stage || getStageFromTrust(currentTrust),
        trustLevel: currentTrust,
        trustDelta,
        mood,
        title: parsed.title || 'Emotional Dynamic Shift',
        catalyst: parsed.catalyst || 'Interactive dialogue exchange with Nate.',
        sabrinasPerspective: parsed.sabrinasPerspective,
        observedBehavior: parsed.observedBehavior,
        keyQuote: parsed.keyQuote || latestModelText.slice(0, 120),
        evolutionNote: parsed.evolutionNote
      };
    }
  } catch (error) {
    // Graceful fallback to heuristic synthesizer
    console.info('Using local heuristic synthesizer for Sabrina perspective:', error);
  }

  // Heuristic Persona-Accurate Synthesis Fallback
  return generateHeuristicMilestone(
    latestUserText,
    latestModelText,
    combinedUserText,
    combinedModelText,
    currentTrust,
    trustDelta,
    mood,
    turnCount
  );
}

/**
 * Persona-accurate heuristic milestone generator.
 */
function generateHeuristicMilestone(
  latestUserText: string,
  latestModelText: string,
  combinedUserText: string,
  combinedModelText: string,
  currentTrust: number,
  trustDelta: number,
  mood: 'Wary' | 'Guarded' | 'Hyper-vigilant' | 'Calm',
  turnCount: number
): EmotionalMilestone {
  const timestamp = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  const id = `milestone-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;

  // Pattern 1: Negative Talk / Invalidation Trigger
  if (
    combinedUserText.includes('calm down') ||
    combinedUserText.includes('overreact') ||
    combinedUserText.includes('crazy') ||
    combinedUserText.includes('dramatic') ||
    trustDelta < -15
  ) {
    return {
      id,
      timestamp,
      turnNumber: turnCount,
      stage: 'Boundary Testing',
      trustLevel: currentTrust,
      trustDelta,
      mood: 'Hyper-vigilant',
      title: 'Invalidation Defense Triggered',
      catalyst: 'Nate used dismissive or invalidating language ("calm down" / pushback).',
      sabrinasPerspective:
        "The moment he told me to 'calm down,' every siren in my head went off. That's the exact playbook people use right before they abandon you—minimize your alarm so you don't fight back. I immediately put the concrete dividers back in place. He's going to have to prove he isn't just another voice telling me I'm the problem.",
      observedBehavior:
        'Jaw tightened sharply; folded arms defensively across her chest; stepped backward; eyes became icy and detached.',
      keyQuote: latestModelText.slice(0, 130) || '"Don\'t tell me to calm down. You don\'t get to dictate my nervous system."',
      evolutionNote:
        'Sharp defensive retreat following perceived invalidation. Hyper-vigilant monitoring reinstated to protect psychological autonomy.'
    };
  }

  // Pattern 2: Trauma Trigger & Sensory Flashback
  if (
    combinedUserText.includes('tommy') ||
    combinedUserText.includes('highway') ||
    combinedUserText.includes('cocaine') ||
    combinedModelText.includes('flashback') ||
    combinedModelText.includes('freezing pavement')
  ) {
    return {
      id,
      timestamp,
      turnNumber: turnCount,
      stage: 'Trauma Recovery & Repair',
      trustLevel: currentTrust,
      trustDelta,
      mood: 'Hyper-vigilant',
      title: 'Visceral Trauma Flashback Encountered',
      catalyst: 'Sensory trigger surfaced past upstate trauma and abandonment.',
      sabrinasPerspective:
        "For a second, I wasn't here—I was back on that frozen shoulder in Rochester listening to power locks snap shut. My throat closed up. But Nate didn't weaponize my panic. He gave me space to catch my breath without mocking me. I'm still shaking, but the room is becoming real again.",
      observedBehavior:
        'Rapid shallow breathing; fingers tightly clutching her collarbone; sudden tremor in her vocal delivery; dilating pupils.',
      keyQuote: latestModelText.slice(0, 130),
      evolutionNote:
        'Acute somatic trigger activated past sensory trauma. The absence of secondary punishment allows tentative emotional de-escalation.'
    };
  }

  // Pattern 3: Genuine Reassurance & Softening Guard
  if (
    combinedUserText.includes('reassure') ||
    combinedUserText.includes('no hidden motive') ||
    combinedUserText.includes('safe space') ||
    combinedUserText.includes('i believe you') ||
    trustDelta > 5 ||
    currentTrust > 60
  ) {
    return {
      id,
      timestamp,
      turnNumber: turnCount,
      stage: currentTrust > 75 ? 'Stage 3: Guarded Reciprocity' : 'Stage 2: Cautious Thawing',
      trustLevel: currentTrust,
      trustDelta,
      mood: currentTrust > 70 ? 'Calm' : 'Guarded',
      title: 'Consistent Kindness Disarms Suspicion',
      catalyst: 'Nate offered patient, steady reassurance without expecting immediate compliance.',
      sabrinasPerspective:
        "I was bracing for the usual bait-and-switch, but he stayed calm. No raised voice, no demanding I smile, no transactional scorekeeping. It's disorienting when someone doesn't punish you for being cautious. A small part of me wanted to pull back, but my shoulders actually dropped an inch.",
      observedBehavior:
        'Hesitant pause; fingers uncurled from her sleeve; brief, direct eye contact; vocal pitch softened with a slight breathy exhale.',
      keyQuote: latestUserText.slice(0, 120),
      evolutionNote:
        'Gradual neurobiological regulation. Predictable benevolence over successive turns begins to challenge her foundational expectation of deceit.'
    };
  }

  // Pattern 4: Intellectual & Astrological Resonance (Astrolabe / True Crime)
  if (
    combinedUserText.includes('scorpio') ||
    combinedUserText.includes('astrolabe') ||
    combinedUserText.includes('natal') ||
    combinedUserText.includes('youtube') ||
    combinedUserText.includes('case') ||
    combinedUserText.includes('psychology')
  ) {
    return {
      id,
      timestamp,
      turnNumber: turnCount,
      stage: currentTrust > 60 ? 'Stage 3: Guarded Reciprocity' : 'Stage 2: Cautious Thawing',
      trustLevel: currentTrust,
      trustDelta: Math.max(trustDelta, 3),
      mood: 'Calm',
      title: 'Shared Intellectual Safe Haven',
      catalyst: 'Intellectual synergy around forensic profiling and her Astrolabe blueprint.',
      sabrinasPerspective:
        "When we talk about forensic crime analysis or my Scorpio Moon pathology, I don't feel like I'm being interrogated. It's the one place where having an obsessive, hyper-vigilant mind is actually valued instead of called 'damaged.' Nate actually listens to my deductions. It makes being here feel purposeful.",
      observedBehavior:
        'Animated hand gestures; rapid, articulate speech cadence; posture straightened with focused forensic curiosity.',
      keyQuote: latestModelText.slice(0, 130),
      evolutionNote:
        'Cognitive engagement acting as a protective anchor. Mutual intellectual respect establishes a bridge for emotional safety.'
    };
  }

  // Pattern 5: Ongoing Guarded Observation
  return {
    id,
    timestamp,
    turnNumber: turnCount,
    stage: getStageFromTrust(currentTrust),
    trustLevel: currentTrust,
    trustDelta,
    mood,
    title: 'Perimeter Observation & Dialogue Continuity',
    catalyst: 'Steady conversational exchange without sudden boundary breaches.',
    sabrinasPerspective:
      "I'm tracking every word he says and how he says it. He hasn't pressured me, which buys him another turn of my attention. Still, trust isn't a gift you hand out on day one; it's an evidence file you build piece by piece.",
    observedBehavior:
      'Attentive gaze; minimal fidgeting; measured vocal responses with subtle analytical pauses.',
    keyQuote: latestUserText.slice(0, 120),
    evolutionNote:
      'Stable baseline maintenance. Sabrina is accumulating behavioral data points to test consistency.'
  };
}
