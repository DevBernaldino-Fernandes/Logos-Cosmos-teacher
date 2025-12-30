
import { FunctionDeclaration, Type } from '@google/genai';

export const updateWhiteboardFunction: FunctionDeclaration = {
  name: 'updateWhiteboard',
  description: 'Adiciona ou limpa conteúdo do quadro branco para o aluno visualizar.',
  parameters: {
    type: Type.OBJECT,
    properties: {
      content: {
        type: Type.STRING,
        description: 'O texto ou markdown a ser exibido no quadro.',
      },
      type: {
        type: Type.STRING,
        enum: ['text', 'header', 'example', 'code'],
        description: 'O tipo de conteúdo para estilização.',
      },
      action: {
        type: Type.STRING,
        enum: ['append', 'clear', 'replace'],
        description: 'Ação a ser realizada no quadro.',
      }
    },
    required: ['content', 'type', 'action'],
  },
};

export function decode(base64: string) {
  const binaryString = atob(base64);
  const len = binaryString.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  return bytes;
}

export function encode(bytes: Uint8Array) {
  let binary = '';
  const len = bytes.byteLength;
  for (let i = 0; i < len; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

export function stringToBase64(str: string): string {
  const bytes = new TextEncoder().encode(str);
  return encode(bytes);
}

export async function decodeAudioData(
  data: Uint8Array,
  ctx: AudioContext,
  sampleRate: number,
  numChannels: number,
): Promise<AudioBuffer> {
  const dataInt16 = new Int16Array(data.buffer);
  const frameCount = dataInt16.length / numChannels;
  const buffer = ctx.createBuffer(numChannels, frameCount, sampleRate);

  for (let channel = 0; channel < numChannels; channel++) {
    const channelData = buffer.getChannelData(channel);
    for (let i = 0; i < frameCount; i++) {
      channelData[i] = dataInt16[i * numChannels + channel] / 32768.0;
    }
  }
  return buffer;
}
