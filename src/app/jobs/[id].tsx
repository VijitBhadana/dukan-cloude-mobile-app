import { useQuery } from '@tanstack/react-query';
import { useLocalSearchParams } from 'expo-router';
import { Briefcase, Building2, Clock, ExternalLink, IndianRupee, MapPin, Rocket, Send, Share2, Users } from 'lucide-react-native';
import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { EmptyState, IconButton, Meta, Skeleton, TopBar } from '@/components/browse/parts';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { MutedText, Text } from '@/components/ui/text';
import { ApiError } from '@/lib/api/client';
import { api } from '@/lib/api/endpoints';
import { formatSalary, JOB_TYPE_LABELS, postedAgo, WORK_MODE_LABELS } from '@/lib/domain/jobs';
import { jobUrl, openWebsite, shareLink } from '@/lib/share';
import { useTheme } from '@/lib/theme/theme-provider';

/** A job (website: app/jobs/[id]) — read here; applying with a resume comes with Phase 4. */
export default function JobScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const { data: job, isPending, isError, error, refetch } = useQuery({
    queryKey: ['job', id],
    queryFn: () => api.jobs.byId(id),
    enabled: !!id,
  });

  if (isPending) {
    return (
      <View className="flex-1">
        <TopBar title="Job" />
        <View className="gap-3 p-4">
          <Skeleton className="h-28 w-full rounded-2xl" />
          <Skeleton className="h-40 w-full rounded-2xl" />
        </View>
      </View>
    );
  }

  if (isError || !job) {
    const gone = error instanceof ApiError && error.status === 404;
    return (
      <View className="flex-1">
        <TopBar title="Job" />
        <View className="p-4">
          <EmptyState
            icon={Briefcase}
            title={gone ? 'This job is no longer available' : "Couldn't load this job"}
            action={gone ? undefined : <Button title="Try again" variant="outline" className="w-40" onPress={() => refetch()} />}
          />
        </View>
      </View>
    );
  }

  const closed = job.isClosed;
  return (
    <View className="flex-1">
      <TopBar
        title={job.title}
        subtitle={job.companyName}
        right={<IconButton icon={Share2} label="Share" onPress={() => shareLink(`${job.title} at ${job.companyName}`, jobUrl(job.id))} />}
      />
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: insets.bottom + 32 }}>
        <Card className="overflow-hidden">
          <View className="gap-1 bg-fuchsia-500/10 p-4">
            <View className="mb-2 h-11 w-11 items-center justify-center rounded-xl bg-surface">
              <Briefcase size={20} color="#C026D3" />
            </View>
            <Text className="font-display-extrabold text-xl leading-tight">{job.title}</Text>
            <Meta icon={Building2} text={`${job.companyName}${job.isStartup ? ' · Startup' : ''}`} color={colors.ink} />
            <MutedText className="text-xs">{job.category.name}</MutedText>
          </View>
          <View className="gap-2 p-4">
            <Meta icon={IndianRupee} text={formatSalary(job)} color={colors.brand} />
            <Meta icon={Briefcase} text={`${JOB_TYPE_LABELS[job.jobType] ?? job.jobType} · ${WORK_MODE_LABELS[job.workMode]}`} />
            {job.experience ? <Meta icon={Rocket} text={`Experience: ${job.experience}`} /> : null}
            {job.location ? <Meta icon={MapPin} text={`${job.location}${job.pincode ? ` · ${job.pincode}` : ''}`} /> : null}
            <Meta icon={Clock} text={`Posted ${postedAgo(job.createdAt)}`} />
            {job._count?.applications != null ? <Meta icon={Users} text={`${job._count.applications} applied`} /> : null}
            {closed ? (
              <View className="mt-1 self-start rounded-full bg-accent-soft px-2.5 py-1">
                <Text className="font-body-semibold text-xs text-accent">No longer accepting applications</Text>
              </View>
            ) : null}
          </View>
        </Card>

        {job.description ? <Section title="About the job" text={job.description} /> : null}
        {job.responsibilities ? <Section title="Responsibilities" text={job.responsibilities} /> : null}
        {job.skills?.length ? (
          <View className="mt-5">
            <Text className="mb-2 font-display text-base">Skills</Text>
            <View className="flex-row flex-wrap gap-2">
              {job.skills.map((s) => (
                <View key={s} className="rounded-full border border-border bg-surface px-3 py-1.5">
                  <Text className="text-xs">{s}</Text>
                </View>
              ))}
            </View>
          </View>
        ) : null}

        {!closed ? (
          <View className="mt-6 gap-2.5">
            <Button title="Apply — coming soon" disabled icon={<Send size={17} color={colors['brand-ink']} />} />
            <MutedText className="text-center text-xs">
              Applying with your resume arrives in a later app update. You can apply on the website now.
            </MutedText>
            <Button
              title="Apply on dukancloude.com"
              variant="outline"
              icon={<ExternalLink size={17} color={colors.ink} />}
              onPress={() => openWebsite(jobUrl(job.id))}
            />
          </View>
        ) : null}
      </ScrollView>
    </View>
  );
}

function Section({ title, text }: { title: string; text: string }) {
  return (
    <View className="mt-5">
      <Text className="mb-2 font-display text-base">{title}</Text>
      <Card className="p-4">
        <Text className="text-sm leading-relaxed">{text}</Text>
      </Card>
    </View>
  );
}
