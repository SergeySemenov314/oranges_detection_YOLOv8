import React, { createContext, useContext, useEffect, useState } from 'react';

export const LANGS = ['ru', 'en'];
export const DEFAULT_LANG = 'ru';
const STORAGE_KEY = 'lang';

// Порядок выбора языка: ?lang= в адресе → сохранённый выбор → русский.
// Параметр в адресе имеет приоритет, чтобы ссылкой можно было открыть
// конкретную языковую версию независимо от прошлого выбора.
export function detectLang() {
  if (typeof window === 'undefined') return DEFAULT_LANG;
  const fromQuery = new URLSearchParams(window.location.search).get('lang');
  if (fromQuery && LANGS.includes(fromQuery.toLowerCase())) {
    return fromQuery.toLowerCase();
  }
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (saved && LANGS.includes(saved)) return saved;
  } catch (e) {
    /* localStorage недоступен — молча берём язык по умолчанию */
  }
  return DEFAULT_LANG;
}

const DICT = {
  ru: {
    locale: 'ru-RU',
    title: 'Детектор свежести апельсинов',
    subtitle: 'Определение свежести апельсинов с помощью YOLOv8',
    infoBtn: 'Как модель создавалась?',
    modalTitle: 'Как создавалась модель',
    close: 'Закрыть',
    uploadTitle: 'Загрузить изображение',
    dropHere: 'Перетащите или нажмите для выбора',
    dropHint: 'JPG, PNG, WebP · до 20 МБ',
    capture: '📸 Снять',
    cancel: '✕ Отмена',
    remove: 'Удалить',
    analyzing: 'Анализ...',
    galleryTitle: 'Галерея тестовых изображений',
    galleryLoading: 'Загрузка...',
    resultsTitle: 'Результаты детекции',
    resultAlt: 'Результат',
    previewAlt: 'Превью',
    cameraError: 'Нет доступа к камере',
    statTotal: 'Всего апельсинов',
    statFresh: 'Свежих',
    statRotten: 'Испорченных',
    statRottenPct: 'Процент брака',
    description: [
      {
        title: 'Датасет',
        text: 'За основу взят публичный датасет с Roboflow, содержащий фотографии апельсинов с разметкой bounding box для двух классов: Fresh Orange и Rotten Orange. Датасет был доразмечен вручную: добавлены bounding boxes для изображений с несколькими апельсинами, где разметка отсутствовала или была некорректной. Полигональная разметка (AI-assisted аннотации) конвертирована в формат bbox. Итоговый датасет: 2695 train / 771 valid / 385 test изображений в формате YOLOv8.',
      },
      {
        title: 'Модель',
        text: 'На первом этапе была обучена модель YOLOv8n (nano) — самая лёгкая версия архитектуры, которая показала mAP50 = 0.911 на тестовой выборке. Для улучшения качества была обучена модель YOLOv8s (small) — одноэтапный детектор объектов на основе свёрточной нейронной сети с большим количеством параметров. Обе модели инициализированы предобученными весами на датасете COCO (transfer learning). Параметры финальной модели: 11 млн весов, 28.4 GFLOPs.',
      },
      {
        title: 'Обучение',
        text: 'Платформа: Kaggle Notebooks, GPU Tesla T4. Фреймворк: Ultralytics 8.4.51, PyTorch 2.10. Параметры обучения: epochs=50, imgsz=640, batch=16, optimizer=auto, patience=10. Финальная модель обучалась все 50 эпох.',
      },
      {
        title: 'Результаты на тестовой выборке (YOLOv8s)',
        text: (
          <>
            mAP50: <b>0.983</b>
            <br />
            mAP50-95: <b>0.965</b>
            <br />
            Precision: <b>0.980</b>
            <br />
            Recall: <b>0.981</b>
          </>
        ),
      },
      {
        title: 'Инференс',
        text: 'Модель принимает изображения любого размера и формата. Перед обработкой изображение масштабируется до внутреннего разрешения модели с сохранением пропорций. При необходимости imgsz можно увеличить для лучшего распознавания мелких объектов на крупных фотографиях. Модель возвращает bounding boxes с классом и confidence для каждого найденного апельсина, а также подсчитывает процент испорченных плодов в партии.',
      },
      {
        title: 'Деплой',
        text: 'Модель упакована в Docker-контейнер с FastAPI-сервисом инференса. Рядом развёрнут Node.js бэкенд на Express, который раздаёт галерею тестовых фото и проксирует запросы к инференсу. Фронтенд на React загружает фото и показывает результат со статистикой по партии.',
      },
    ],
  },

  en: {
    locale: 'en-US',
    title: 'Orange Freshness Detector',
    subtitle: 'Detect orange freshness with YOLOv8',
    infoBtn: 'How was the model built?',
    modalTitle: 'How the model was built',
    close: 'Close',
    uploadTitle: 'Upload an image',
    dropHere: 'Drag an image here or click to select one',
    dropHint: 'JPG, PNG, WebP · up to 20 MB',
    capture: '📸 Capture',
    cancel: '✕ Cancel',
    remove: 'Remove',
    analyzing: 'Analyzing...',
    galleryTitle: 'Test image gallery',
    galleryLoading: 'Loading...',
    resultsTitle: 'Detection results',
    resultAlt: 'Detection result',
    previewAlt: 'Preview',
    cameraError: 'Camera access is unavailable',
    statTotal: 'Total oranges',
    statFresh: 'Fresh',
    statRotten: 'Rotten',
    statRottenPct: 'Rotten percentage',
    description: [
      {
        title: 'Dataset',
        text: 'The project uses a public Roboflow dataset of orange photos with bounding boxes for two classes: Fresh Orange and Rotten Orange. We manually added missing or corrected bounding boxes in images with multiple oranges. Polygon annotations (AI-assisted) were converted to bounding boxes. The final YOLOv8 dataset contains 2,695 training, 771 validation, and 385 test images.',
      },
      {
        title: 'Model',
        text: 'First, we trained YOLOv8n (nano), the lightest version of the architecture. It achieved mAP50 = 0.911 on the test set. To improve performance, we trained YOLOv8s (small), a single-stage convolutional object detector with more parameters. Both models were initialized with weights pretrained on COCO (transfer learning). The final model has 11 million parameters and requires 28.4 GFLOPs.',
      },
      {
        title: 'Training',
        text: 'Platform: Kaggle Notebooks with a Tesla T4 GPU. Frameworks: Ultralytics 8.4.51 and PyTorch 2.10. Training settings: epochs=50, imgsz=640, batch=16, optimizer=auto, patience=10. The final model completed all 50 epochs.',
      },
      {
        title: 'Test set results (YOLOv8s)',
        text: (
          <>
            mAP50: <b>0.983</b>
            <br />
            mAP50-95: <b>0.965</b>
            <br />
            Precision: <b>0.980</b>
            <br />
            Recall: <b>0.981</b>
          </>
        ),
      },
      {
        title: 'Inference',
        text: 'The model accepts images of different sizes and formats. Before processing, each image is resized to the model’s input resolution while preserving its aspect ratio. If needed, imgsz can be increased to improve detection of small objects in large photos. The model returns a bounding box, class, and confidence score for each detected orange, and calculates the percentage of rotten fruit in the batch.',
      },
      {
        title: 'Deployment',
        text: 'The model runs in a Docker container with a FastAPI inference service. A Node.js backend built with Express serves the test photo gallery and proxies inference requests. The React frontend uploads photos and displays the results with batch statistics.',
      },
    ],
  },
};

const LangContext = createContext(null);

export function LangProvider({ children }) {
  const [lang, setLangState] = useState(detectLang);

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  const setLang = (next) => {
    if (!LANGS.includes(next)) return;
    setLangState(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, next);
    } catch (e) {
      /* приватный режим — выбор просто не переживёт перезагрузку */
    }
    const url = new URL(window.location.href);
    url.searchParams.set('lang', next);
    window.history.replaceState({}, '', url);
  };

  const t = (key) => {
    const value = DICT[lang][key];
    return value === undefined ? DICT[DEFAULT_LANG][key] : value;
  };

  return <LangContext.Provider value={{ lang, setLang, t }}>{children}</LangContext.Provider>;
}

export function useLang() {
  const ctx = useContext(LangContext);
  if (!ctx) throw new Error('useLang вызван вне LangProvider');
  return ctx;
}
