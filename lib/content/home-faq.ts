import { cachePublicContent } from "./public-cache";
import { connectDB } from "@/lib/db/connect";
import FAQ from "@/models/FAQ";
import { sanitizeBlogContent } from "@/lib/security/sanitize-blog-html";

export const getHomepageFAQs = cachePublicContent("homepage-faq", async () => {
  await connectDB();
  const rows = await FAQ.find({ published: true })
    .sort({ featured: -1, displayOrder: 1, createdAt: -1 })
    .limit(15)
    .select("question slug answer category featured")
    .lean();
  return rows.filter(row => row.question?.trim() && row.answer?.trim())
    .map(row => ({
      id: String(row._id),
      question: row.question,
      slug: row.slug,
      answer: sanitizeBlogContent(row.answer).html,
      category: row.category ?? null,
      featured: Boolean(row.featured),
    }))
    .filter(row => row.answer.trim())
    .slice(0, 7);
});
