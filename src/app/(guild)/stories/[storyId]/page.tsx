import { notFound } from "next/navigation";
import StoryReader from "@/Containers/GuildStories/components/StoryReader";
import { publishedStories } from "@/Data/story";
import { caelChapters } from "@/Data/stories/cael";

export default async function StoryPage({
  params,
}: {
  params: Promise<{ storyId: string }>;
}) {
  const { storyId } = await params;
  const story = publishedStories.find((entry) => entry.id === storyId);
  if (!story) notFound();
  return <StoryReader story={{ ...story, chapters: caelChapters }} />;
}
