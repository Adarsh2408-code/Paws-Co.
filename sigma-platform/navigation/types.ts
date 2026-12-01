import type { ContentType } from "../features/engagement/types/engagement.types";
import type { NavigatorScreenParams } from "@react-navigation/native";
import type { CreateStackParamList } from "../features/create/types/create.navigation.types";

export type AuthStackParamList = {
  Splash: undefined;
  Login: undefined;
  ForgotPassword: undefined;
  ResetPassword: { email: string };
  Signup: undefined;
  OtpVerification: { 
    registerData: { 
      email: string; 
      password: string; 
      fullName: string; 
      profileDraft?: {
        userName: string;
        bio: string;
        planType: number;
        profileImageUri?: string | null;
        interestKeys?: string[];
        businessProfile?: {
          businessName: string;
          legalEntityName: string;
          businessEmail: string;
          businessPhone: string;
          website: string;
          registrationNumber: string;
          taxId: string;
          industry: string;
          businessCountry: string;
          businessCity: string;
          businessAddress: string;
          contactPersonName: string;
          contactPersonRole: string;
          complianceAccepted: boolean;
        };
      };
    }
  };
  CreateProfile: {
    accessToken?: string;
    email: string;
    fullName: string;
    preAuth?: boolean;
    registerData?: {
      email: string;
      password: string;
      fullName: string;
    };
  };
  BusinessCreateProfile: {
    accessToken?: string;
    email: string;
    fullName: string;
    preAuth?: boolean;
    registerData?: {
      email: string;
      password: string;
      fullName: string;
    };
  };
  BusinessPaywall: {
    registerData: {
      email: string;
      password: string;
      fullName: string;
      profileDraft?: {
        userName: string;
        bio: string;
        planType: number;
        profileImageUri?: string | null;
        interestKeys?: string[];
        businessProfile?: {
          businessName: string;
          legalEntityName: string;
          businessEmail: string;
          businessPhone: string;
          website: string;
          registrationNumber: string;
          taxId: string;
          industry: string;
          businessCountry: string;
          businessCity: string;
          businessAddress: string;
          contactPersonName: string;
          contactPersonRole: string;
          complianceAccepted: boolean;
        };
      };
    };
  };
};

export type MainTabParamList = {
  Home: NavigatorScreenParams<FeedStackParamList> | undefined;
  Discover: undefined;
  Reels: undefined;
  Learning: NavigatorScreenParams<LearningStackParamList> | undefined;
  Profile: NavigatorScreenParams<ProfileStackParamList> | undefined;
};

export type ProfileStackParamList = {
  ProfileHome: undefined;
  BusinessProfile: undefined;
  RoleDashboard: undefined;
  EditProfile: undefined;
  Settings: undefined;
  SettingsCategory: { section: string };
  SettingsDetail: { title: string; itemId: string };
  ConnectionRequests: undefined;
  ProfileInsights: undefined;
  NetworkSearch: undefined;
  ProfilePeopleList: { userId: string; mode: "followers" | "following" | "mutual" | "connections"; title?: string };
  UserProfile: {
    userId: string;
    userName: string;
    fullName: string;
    bio?: string;
    avatarUrl?: string;
  };
  PostDetails: { postId: string };
};

export type LearningStackParamList = {
  LearningHome: undefined;
  Notifications: undefined;
  LearningCatalog: { category?: string } | undefined;
  LearningCourseDetails: { courseId: string };
  LearningLessonPlayer: { courseId: string; lessonId: string };
  LearningCourseManage: { courseId: string };
  LearningHistory: undefined;
  LearningPlans: undefined;
  LearningCreatorStudio: undefined;
  LearningDrafts: undefined;
  LearningAnalytics: { courseId?: string } | undefined;
};

export type AdminStackParamList = {
  AdminHome: undefined;
  AdminUsers: undefined;
  AdminPosts: undefined;
  AdminReports: undefined;
  AdminAnalytics: undefined;
  AdminRoles: undefined;
  AdminAuditLogs: undefined;
  AdminSettings: undefined;
};

export type ModeratorStackParamList = {
  ModeratorHome: undefined;
  ModeratorQueue: undefined;
  ModeratorContent: undefined;
  ModeratorUsers: undefined;
  ModeratorLogs: undefined;
  ModeratorSettings: undefined;
};

export type DiscoverStackParamList = {
  DiscoverHome: undefined;
  SearchResults: { query?: string };
  PostDetails: { postId: string };
  UserProfile: {
    userId: string;
    userName: string;
    fullName: string;
    bio?: string;
    avatarUrl?: string;
  };
  ProfilePeopleList: { userId: string; mode: "followers" | "following" | "mutual" | "connections"; title?: string };
  ConnectionRequests: undefined;
  NetworkSearch: undefined;
};

export type FeedStackParamList = {
  HomeFeed: undefined;
  Notifications: undefined;
  Inbox: undefined;
  StartConversation: undefined;
  NewGroup: undefined;
  Chat: {
    chatId: string;
    peerName?: string;
    peerAvatarUrl?: string;
    /** Sent automatically once when the chat opens (e.g. share post). */
    initialMessages?: string[];
  };
  GroupChat: { roomId: string; groupName: string; memberIds: string[] };
  ChatDetails: { chatId: string };
  PostDetails: { postId: string };
  PostAnalytics: { postId: string };
  CommentsThread: { contentType: ContentType; contentId: string };
  Share: { contentType: ContentType; contentId: string };
  StoryViewer: { storyId: string };
  UserProfile: {
    userId: string;
    userName: string;
    fullName: string;
    bio?: string;
    avatarUrl?: string;
  };
  ProfilePeopleList: { userId: string; mode: "followers" | "following" | "mutual" | "connections"; title?: string };
  ConnectionRequests: undefined;
  NetworkSearch: undefined;
} & CreateStackParamList;
