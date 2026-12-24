import { defineCollection } from 'astro:content';
import { file } from 'astro/loaders';
import { z } from 'astro/zod';

const catalogue = defineCollection({
  loader: file('src/content/catalogue.json'),
  schema: z.object({
    id: z.string(),
    order: z.number(),
    status: z.enum(['catalogue', 'upcoming']),
    name: z.string(),
    meaning: z.string(),
    category: z.string(),
    description: z.string(),
    card: z.string().nullable().optional(),
    tag: z.string().optional(),
    approvedColors: z.boolean().optional(),
    colors: z.array(z.object({
      name: z.string(),
      hex: z.string(),
      image: z.string()
    })).optional(),
    kind: z.string().optional(),
    price: z.number().optional(),
    sizes: z.array(z.string()).optional()
  })
});

export const collections = { catalogue };
