import { render } from '@testing-library/react-native';
import {
  FamIcon,
  FavoriteHeartIcon,
  FilterIcon,
  HistoryIcon,
  MenuIcon,
  PlusIcon,
  SearchIcon,
} from './fam-icon';

describe('shared Fam icons', () => {
  it('renders default and explicit sizing, tint, and fill options', async () => {
    const result = await render(
      <>
        <FamIcon name="overview" size={24} />
        <FamIcon name="profile" size={20} color="#123456" />
        <MenuIcon />
        <MenuIcon color="#123456" />
        <PlusIcon />
        <PlusIcon size={32} color="#123456" />
        <SearchIcon />
        <SearchIcon size={20} color="#123456" />
        <HistoryIcon />
        <HistoryIcon size={20} color="#123456" />
        <FilterIcon />
        <FilterIcon size={20} color="#123456" />
        <FavoriteHeartIcon />
        <FavoriteHeartIcon color="#123456" filled />
      </>,
    );

    expect(result.toJSON()).not.toBeNull();
  });
});
