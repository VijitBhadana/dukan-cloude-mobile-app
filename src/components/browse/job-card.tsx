import { router } from 'expo-router';
import { Briefcase, Building2, Clock, IndianRupee, MapPin } from 'lucide-react-native';
import { Pressable, View } from 'react-native';
import type { Rating } from '@/lib/api/types';
import { formatSalary, JOB_TYPE_LABELS, WORK_MODE_LABELS, type JobType, type WorkMode } from '@/lib/domain/jobs';
import { shortCloudeName, timeAgo } from '@/lib/format';
import { useTheme } from '@/lib/theme/theme-provider';
import { Card } from '../ui/card';
import { MutedText, Text } from '../ui/text';
import { Meta, RatingBadge } from './parts';

export type JobCardData = {
  id: string;
  title: string;
  companyName: string;
  location: string | null;
  workMode: WorkMode;
  jobType: string;
  salaryMin: number | null;
  salaryMax: number | null;
  salaryPeriod: 'MONTHLY' | 'YEARLY';
  experience: string | null;
  createdAt: string;
  category: { name: string; cloude?: { name: string } };
};

/** An open job (website: fresh-job-card.tsx / job board card). */
export function JobCard({ job, rating }: { job: JobCardData; rating?: Rating }) {
  const { colors } = useTheme();
  const typeLabel = JOB_TYPE_LABELS[job.jobType as JobType] ?? job.jobType;

  return (
    <Pressable
      onPress={() => router.push({ pathname: '/jobs/[id]', params: { id: job.id } })}
      accessibilityRole="button"
      accessibilityLabel={`${job.title} at ${job.companyName}`}
      style={({ pressed }) => pressed && { opacity: 0.92 }}
    >
      <Card className="overflow-hidden">
        <View className="flex-row items-center gap-3 bg-fuchsia-500/10 p-3.5">
          <View className="h-11 w-11 items-center justify-center rounded-xl bg-surface">
            <Briefcase size={20} color="#C026D3" />
          </View>
          <View className="min-w-0 flex-1">
            <Text className="font-display text-base leading-tight" numberOfLines={2}>
              {job.title}
            </Text>
            <MutedText className="mt-0.5 text-[11px]" numberOfLines={1}>
              {job.category.cloude ? `${shortCloudeName(job.category.cloude.name)} · ` : ''}
              {job.category.name}
            </MutedText>
          </View>
          <View className="rounded-full bg-fuchsia-600 px-2 py-0.5">
            <Text className="font-body-bold text-[10px] uppercase tracking-wide text-white">Hiring</Text>
          </View>
        </View>

        <View className="gap-1.5 p-3.5">
          <View className="flex-row items-center justify-between gap-2">
            <Meta icon={Building2} text={job.companyName} color={colors.ink} className="flex-1" />
            {rating ? <RatingBadge rating={rating} /> : null}
          </View>
          <Meta icon={IndianRupee} text={formatSalary(job)} color={colors.brand} />
          <MutedText className="text-xs">
            {typeLabel} · {WORK_MODE_LABELS[job.workMode]}
            {job.experience ? ` · ${job.experience}` : ''}
          </MutedText>
          <View className="mt-1 flex-row items-center justify-between gap-3">
            {job.location ? <Meta icon={MapPin} text={job.location} className="flex-1" /> : <View />}
            <Meta icon={Clock} text={timeAgo(job.createdAt)} />
          </View>
        </View>
      </Card>
    </Pressable>
  );
}
