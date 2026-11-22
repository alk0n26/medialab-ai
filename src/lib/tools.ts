import { z } from 'zod';
export const toolIds = ['headlines', 'longread', 'interview', 'summary', 'style'] as const;
export type ToolId = typeof toolIds[number];
export const tools = [
  { id: 'headlines', name: 'Заголовки', title: 'Заголовок, который заметят', description: 'Пять ракурсов одной истории. Выберите тот, который звучит по-вашему.', short: 'Найдите точные слова', label: 'Суть новости или исходный текст', hint: 'Получите 5 вариантов заголовка с разной подачей.', action: 'Создать заголовки', icon: 'Type' },
  { id: 'longread', name: 'Лонгрид', title: 'Дайте истории больше места', description: 'Превратите короткую новость в связный материал с драматургией и структурой.', short: 'Раскройте историю', label: 'Новость для большого материала', hint: 'Лид, контекст, основная часть и финал — на основе ваших фактов.', action: 'Создать лонгрид', icon: 'AlignLeft' },
  { id: 'interview', name: 'Интервью', title: 'Хорошая беседа начинается здесь', description: 'Подготовьте вопросы, которые помогут раскрыть тему и собеседника.', short: 'Спросите о главном', label: 'Тема, собеседник и контекст интервью', hint: '10 открытых вопросов: от знакомства до сложных тем.', action: 'Подготовить вопросы', icon: 'MessagesSquare' },
  { id: 'summary', name: 'Саммари', title: 'Всё главное. Без лишнего.', description: 'Соберите суть большого материала в короткое резюме и ключевые тезисы.', short: 'Сохраните суть', label: 'Материал для краткого пересказа', hint: 'Короткое резюме и 3–5 ключевых тезисов.', action: 'Сократить материал', icon: 'ListFilter' },
  { id: 'style', name: 'Редактор стиля', title: 'Тот же смысл. Новое звучание.', description: 'Адаптируйте подачу под аудиторию, сохранив факты исходного материала.', short: 'Настройте голос текста', label: 'Текст для редактирования', hint: 'Новый стиль без выдуманных фактов и цитат.', action: 'Изменить стиль', icon: 'SlidersHorizontal' }
] as const;
export const styles = ['Информационный', 'Живой и разговорный', 'Аналитический', 'Для соцсетей'] as const;
export const requestSchema = z.object({
  tool: z.enum(toolIds), text: z.string().trim().min(40, 'Добавьте исходный текст в большое поле — минимум 40 символов. Можно нажать «Вставить пример» над этим полем.').max(12000, 'Максимум 12 000 символов.'),
  style: z.enum(styles).default('Информационный'),
  audience: z.string().trim().max(120).default('Широкая аудитория')
}).strict();
export type GenerateInput = z.infer<typeof requestSchema>;
export type Generation = GenerateInput & {id: string; result: string; createdAt: string; demo: boolean; cached?: boolean; tokens?: number};
export const exampleText = 'В городском университете открылась студенческая медиалаборатория. Здесь будут записывать подкасты, снимать короткие документальные фильмы и выпускать цифровую газету. Оборудование доступно студентам всех факультетов. Первые открытые мастер-классы пройдут в декабре. Проект создан при поддержке выпускников университета.';
