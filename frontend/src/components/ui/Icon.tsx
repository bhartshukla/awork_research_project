import addLine from 'remixicon/icons/System/add-line.svg?inline';
import subtractLine from 'remixicon/icons/System/subtract-line.svg?inline';
import arrowDownSLine from 'remixicon/icons/Arrows/arrow-down-s-line.svg?inline';
import arrowLeftLine from 'remixicon/icons/Arrows/arrow-left-line.svg?inline';
import arrowRightLine from 'remixicon/icons/Arrows/arrow-right-line.svg?inline';
import arrowRightUpLine from 'remixicon/icons/Arrows/arrow-right-up-line.svg?inline';
import arrowUpLine from 'remixicon/icons/Arrows/arrow-up-line.svg?inline';
import arrowUpSLine from 'remixicon/icons/Arrows/arrow-up-s-line.svg?inline';
import barChart2Line from 'remixicon/icons/Business/bar-chart-2-line.svg?inline';
import bookOpenLine from 'remixicon/icons/Document/book-open-line.svg?inline';
import bookmarkFill from 'remixicon/icons/Business/bookmark-fill.svg?inline';
import bookmarkLine from 'remixicon/icons/Business/bookmark-line.svg?inline';
import robotLine from 'remixicon/icons/User & Faces/robot-line.svg?inline';
import chat3Line from 'remixicon/icons/Communication/chat-3-line.svg?inline';
import closeLine from 'remixicon/icons/System/close-line.svg?inline';
import database2Line from 'remixicon/icons/Device/database-2-line.svg?inline';
import deleteBin6Line from 'remixicon/icons/System/delete-bin-6-line.svg?inline';
import doubleQuotesL from 'remixicon/icons/Editor/double-quotes-l.svg?inline';
import download2Line from 'remixicon/icons/System/download-2-line.svg?inline';
import edit2Line from 'remixicon/icons/Design/edit-2-line.svg?inline';
import equalizer2Line from 'remixicon/icons/Media/equalizer-2-line.svg?inline';
import externalLinkLine from 'remixicon/icons/System/external-link-line.svg?inline';
import fileList3Line from 'remixicon/icons/Document/file-list-3-line.svg?inline';
import fileSearchLine from 'remixicon/icons/Document/file-search-line.svg?inline';
import filter3Line from 'remixicon/icons/System/filter-3-line.svg?inline';
import flowChart from 'remixicon/icons/Editor/flow-chart.svg?inline';
import focus3Line from 'remixicon/icons/Design/focus-3-line.svg?inline';
import historyLine from 'remixicon/icons/System/history-line.svg?inline';
import informationLine from 'remixicon/icons/System/information-line.svg?inline';
import layoutGridLine from 'remixicon/icons/Design/layout-grid-line.svg?inline';
import listCheck2 from 'remixicon/icons/Editor/list-check-2.svg?inline';
import loader4Line from 'remixicon/icons/System/loader-4-line.svg?inline';
import lock2Line from 'remixicon/icons/System/lock-2-line.svg?inline';
import mailLine from 'remixicon/icons/Business/mail-line.svg?inline';
import menuLine from 'remixicon/icons/System/menu-line.svg?inline';
import questionLine from 'remixicon/icons/System/question-line.svg?inline';
import refreshLine from 'remixicon/icons/System/refresh-line.svg?inline';
import scales3Line from 'remixicon/icons/Others/scales-3-line.svg?inline';
import searchLine from 'remixicon/icons/System/search-line.svg?inline';
import settings3Line from 'remixicon/icons/System/settings-3-line.svg?inline';
import toolsLine from 'remixicon/icons/Design/tools-line.svg?inline';
import facebookLine from 'remixicon/icons/Logos/facebook-line.svg?inline';
import discordLine from 'remixicon/icons/Logos/discord-line.svg?inline';
import githubLine from 'remixicon/icons/Logos/github-line.svg?inline';
import instagramLine from 'remixicon/icons/Logos/instagram-line.svg?inline';
import linkedinLine from 'remixicon/icons/Logos/linkedin-line.svg?inline';
import twitterXLine from 'remixicon/icons/Logos/twitter-x-line.svg?inline';
import youtubeLine from 'remixicon/icons/Logos/youtube-line.svg?inline';

const icons: Record<string, string> = {
  'add-line': addLine,
  'subtract-line': subtractLine,
  'arrow-down-s-line': arrowDownSLine,
  'arrow-left-line': arrowLeftLine,
  'arrow-right-line': arrowRightLine,
  'arrow-right-up-line': arrowRightUpLine,
  'arrow-up-line': arrowUpLine,
  'arrow-up-s-line': arrowUpSLine,
  'bar-chart-2-line': barChart2Line,
  'book-open-line': bookOpenLine,
  'bookmark-fill': bookmarkFill,
  'bookmark-line': bookmarkLine,
  'robot-line': robotLine,
  'chat-3-line': chat3Line,
  'close-line': closeLine,
  'database-2-line': database2Line,
  'delete-bin-6-line': deleteBin6Line,
  'double-quotes-l': doubleQuotesL,
  'download-2-line': download2Line,
  'edit-2-line': edit2Line,
  'equalizer-2-line': equalizer2Line,
  'external-link-line': externalLinkLine,
  'file-list-3-line': fileList3Line,
  'file-search-line': fileSearchLine,
  'filter-3-line': filter3Line,
  'flow-chart': flowChart,
  'focus-3-line': focus3Line,
  'history-line': historyLine,
  'information-line': informationLine,
  'layout-grid-line': layoutGridLine,
  'list-check-2': listCheck2,
  'loader-4-line': loader4Line,
  'lock-2-line': lock2Line,
  'mail-line': mailLine,
  'menu-line': menuLine,
  'question-line': questionLine,
  'refresh-line': refreshLine,
  'scales-3-line': scales3Line,
  'search-line': searchLine,
  'settings-3-line': settings3Line,
  'tools-line': toolsLine,
  'facebook-line': facebookLine,
  'discord-line': discordLine,
  'github-line': githubLine,
  'instagram-line': instagramLine,
  'linkedin-line': linkedinLine,
  'twitter-x-line': twitterXLine,
  'youtube-line': youtubeLine,
};

export function Icon({ name, className = '' }: { name: string; className?: string }) {
  const asset = icons[name];
  return asset ? <span className={`app-icon ${className}`} style={{ maskImage: `url("${asset}")` }} aria-hidden="true" /> : null;
}
