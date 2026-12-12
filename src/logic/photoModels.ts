// Sve za provjeru sadržaja fotografije u jednom dijelu koda: učitava se tek pri prvom slikanju
// (TensorFlow.js je velik – ne smije usporiti otvaranje aplikacije).
import * as tf from '@tensorflow/tfjs';
import * as coco from '@tensorflow-models/coco-ssd';
import * as mobilenet from '@tensorflow-models/mobilenet';
import * as nsfw from 'nsfwjs/core';

export async function loadModels(base: string) {
  await tf.ready();
  const [det, cls, net] = await Promise.all([
    coco.load({ base: 'lite_mobilenet_v2', modelUrl: base + 'coco-ssd/model.json' }),
    nsfw.load(base + 'nsfw/model.json', { size: 224 }),
    mobilenet.load({ version: 2, alpha: 1.0, modelUrl: base + 'mobilenet/model.json' })
  ]);
  return {
    detect: (img: HTMLImageElement) => det.detect(img, 20, 0.15),
    classify: (img: HTMLImageElement) => cls.classify(img, 5),
    // što je na slici (ImageNet): među kategorijama su i „boca vina” i „crno vino”
    what: (img: HTMLImageElement) => net.classify(img, 10)
  };
}
