import { getDocContent } from '@/lib/docs'
import Markdown from '@/components/Markdown'
import { notFound } from 'next/navigation'

export const runtime = 'edge'

export default async function DocContentPage({ params }: { params: Promise<{ slug: string }> }) {
  const resolvedParams = await params
  const content = await getDocContent(resolvedParams.slug)

  if (!content) {
    notFound()
  }

  return <Markdown content={content} />
}
