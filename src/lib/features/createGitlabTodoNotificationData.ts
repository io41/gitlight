import { storage } from './storage';
import { getGitlabIcon } from '../helpers';
import type {
	GitlabTodo,
	GitlabIssue,
	GitlabMergeRequest,
	NotificationData,
	SavedNotifications
} from '../types';

function getTodoDescription(todo: GitlabTodo): string {
	const type = todo.target_type === 'Issue' ? 'issue' : 'merge request';
	switch (todo.action_name) {
		case 'assigned':
			return `*assigned* this ${type} to you`;
		case 'mentioned':
			return `*mentioned* you`;
		case 'directly_addressed':
			return `*mentioned* you directly`;
		case 'approval_required':
			return `*requested your approval*`;
		case 'build_failed':
			return `*build failed*`;
		case 'unmergeable':
			return `merge request is *unmergeable*`;
		case 'marked':
			return `*marked* a todo for you`;
		case 'merge_train_removed':
			return `*removed from merge train*`;
		case 'member_access_requested':
			return `*requested access*`;
	}
}

function getTodoNotificationType(todo: GitlabTodo): NotificationData['type'] {
	switch (todo.target_type) {
		case 'MergeRequest':
			return 'pr';
		case 'Issue':
			return 'issue';
		case 'Commit':
			return 'commit';
		default:
			return 'issue';
	}
}

function getTodoIcon(todo: GitlabTodo): NotificationData['icon'] {
	if (todo.target_type === 'Commit') return 'commit';
	if (todo.target_type === 'MergeRequest' || todo.target_type === 'Issue') {
		try {
			return getGitlabIcon(todo.target as GitlabMergeRequest | GitlabIssue);
		} catch {
			return todo.target_type === 'MergeRequest' ? 'open-pr' : 'open-issue';
		}
	}
	return 'open-issue';
}

export function createGitlabTodoNotificationData(
	todo: GitlabTodo,
	savedNotifications: SavedNotifications
): NotificationData | null {
	const id = `todo-${todo.id}`;
	const previous = savedNotifications.find((n) => n.id === id);
	const status = previous?.status || 'unread';
	const muted = previous?.muted || false;

	const gitlabOrigin = storage.get('gitlab-url') ?? 'https://gitlab.com';
	const pathParts = todo.project.path_with_namespace.split('/');
	const namespace = `${pathParts[0]}/${pathParts[pathParts.length - 1]}`;

	return {
		id,
		from: 'gitlab',
		status,
		muted,
		time: todo.created_at,
		title: todo.target.title,
		type: getTodoNotificationType(todo),
		icon: getTodoIcon(todo),
		description: getTodoDescription(todo),
		url: todo.target_url,
		number: todo.target.iid,
		labels: [],
		author: {
			login: todo.author.username,
			avatar: todo.author.avatar_url,
			name: todo.author.name
		},
		creator: {
			login: todo.target.author.username,
			avatar: todo.target.author.avatar_url,
			name: todo.target.author.name
		},
		repository: {
			id: todo.project.id,
			url: `${gitlabOrigin}/${todo.project.path_with_namespace}`,
			domain: new URL(gitlabOrigin).host,
			namespace
		},
		gitlabTodoId: todo.id
	};
}
